import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useRooms } from '../hooks/useRooms';
import { useOccupants } from '../hooks/useOccupants';
import Button from '../components/Button';
import TextField from '../components/TextField';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import { colors, spacing, typography, MIN_TOUCH_TARGET } from '../theme/tokens';

type MainStackParamList = {
  MainTabs: undefined;
  RoomDetail: { roomId: string };
  AddOccupant: { roomId?: string };
};

// Consent version string; the Security Rules accept it as-is (<= 8 chars).
const CONSENT_VERSION = 'v1';

// Step 1: details.
const detailsSchema = z.object({
  fullName: z.string().min(1, 'Full name is required').max(120, 'Name is too long'),
  mobile: z.string().min(7, 'Mobile number is too short').max(16, 'Mobile number is too long'),
  emergencyContact: z.string().max(40, 'Emergency contact is too long').optional(),
  roomId: z.string().min(1, 'Room is required'),
  moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
});

// Step 2: lease + consent. Consent must be explicitly accepted (the write is
// refused by the Security Rules without consentAt; the schema enforces the
// UI side of the same invariant).
const leaseSchema = z.object({
  leaseLength: z.union([z.literal(6), z.literal(12), z.literal('custom')]),
  rentCentavos: z.string().regex(/^\d+$/, 'Rent must be a whole number of centavos'),
  depositCentavos: z.string().regex(/^\d+$/, 'Deposit must be a whole number of centavos'),
  dueDay: z.number().min(1, 'Due day must be 1-28').max(28, 'Due day must be 1-28'),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: 'You must accept the consent',
  }),
});

type DetailsForm = z.infer<typeof detailsSchema>;
type LeaseForm = z.infer<typeof leaseSchema>;

interface SavedResult {
  roomLabel: string;
  moveInDate: string;
  rentCentavos: number;
  firstPaymentDue: string;
}

export const AddOccupantScreen: React.FC<{ roomId?: string }> = ({ roomId: propRoomId }) => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'AddOccupant'>>();
  const initialRoomId = propRoomId ?? route.params?.roomId;
  const { auth } = useAuth();
  const { rooms, status: roomsStatus } = useRooms();
  const { addOccupant } = useOccupants(initialRoomId ?? '');

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId ?? '');
  const [roomPickerOpen, setRoomPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedResult | null>(null);

  // Step 1 form.
  const detailsMethods = useForm<DetailsForm>({
    resolver: zodResolver(detailsSchema),
    defaultValues: {
      fullName: '',
      mobile: '',
      emergencyContact: '',
      roomId: initialRoomId ?? '',
      moveInDate: new Date().toISOString().slice(0, 10),
    },
    mode: 'onBlur',
  });

  // Step 2 form.
  const leaseMethods = useForm<LeaseForm>({
    resolver: zodResolver(leaseSchema),
    defaultValues: {
      leaseLength: 12,
      rentCentavos: '350000',
      depositCentavos: '700000',
      dueDay: 15,
      consentAccepted: false,
    },
    mode: 'onBlur',
  });

  useEffect(() => {
    if (initialRoomId) {
      const target = rooms.find((r) => r.id === initialRoomId);
      if (target?.defaultRentCentavos !== undefined) {
        leaseMethods.setValue('rentCentavos', String(target.defaultRentCentavos));
      }
    }
  }, [initialRoomId, rooms, leaseMethods]);

  const handleDetailsSubmit = useCallback(
    (data: DetailsForm) => {
      setSelectedRoomId(data.roomId);
      const selectedRoom = rooms.find((r) => r.id === data.roomId);
      if (selectedRoom?.defaultRentCentavos !== undefined) {
        leaseMethods.setValue('rentCentavos', String(selectedRoom.defaultRentCentavos));
      }
      setStep(2);
    },
    [rooms, leaseMethods]
  );

  const handleLeaseSubmit = useCallback(
    async (data: LeaseForm) => {
      if (!selectedRoomId || auth.status !== 'signedIn') return;
      setSubmitting(true);
      setSubmitError(null);

      const details = detailsMethods.getValues();
      const result = await addOccupant({
        roomId: selectedRoomId,
        fullName: details.fullName,
        mobile: details.mobile,
        emergencyContact: details.emergencyContact || undefined,
        moveInDate: details.moveInDate,
        lease: {
          // 'custom' has no length input yet (P2); it submits as 12 months.
          lengthMonths: data.leaseLength === 'custom' ? 12 : data.leaseLength,
          rentCentavos: Number(data.rentCentavos),
          dueDay: data.dueDay,
          depositCentavos: Number(data.depositCentavos),
        },
        consent: { accepted: data.consentAccepted, version: CONSENT_VERSION },
      });

      if (result.error) {
        // Generic message only — never surface rule internals (spec Rule 6).
        setSubmitError(result.error.message);
      } else {
        const room = rooms.find((r) => r.id === selectedRoomId);
        setSaved({
          roomLabel: room?.label ?? 'Room',
          moveInDate: details.moveInDate,
          rentCentavos: Number(data.rentCentavos),
          firstPaymentDue: computeFirstPaymentDue(details.moveInDate, data.dueDay),
        });
        setStep(3);
      }
      setSubmitting(false);
    },
    [selectedRoomId, auth.status, rooms, addOccupant, detailsMethods]
  );

  const handleRecordDeposit = useCallback(() => {
    Alert.alert(
      t('addOccupant.recordDeposit', 'Record Deposit Payment'),
      'Deposit payment capture lands in Billing (P2).'
    );
  }, [t]);

  const handleSendSummary = useCallback(() => {
    Alert.alert(
      t('addOccupant.sendSummary', 'Send Move-in Summary'),
      'Move-in summary sharing via SMS/Messenger lands in Billing (P2).'
    );
  }, [t]);

  const handleBackToRooms = useCallback(() => {
    navigation.navigate('MainTabs');
  }, [navigation]);

  const stepLabels = [
    t('addOccupant.step1', 'Details'),
    t('addOccupant.step2', 'Lease'),
    t('addOccupant.step3', 'Confirm'),
  ];

  const renderStep1 = () => (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <ProgressBar current={1} total={3} stepLabels={stepLabels} testID="add-occupant-progress" />

      <Card style={styles.card} testID="add-occupant-details-card">
        <Text style={styles.sectionTitle}>{t('addOccupant.detailsTitle', 'Occupant Details')}</Text>

        {roomsStatus === 'empty' ? (
          <View style={styles.emptyRoomsNotice}>
            <Text style={styles.errorText}>
              {t('rooms.emptyMessage', 'Add your first room to start tracking rent and utilities.')}
            </Text>
            <Button
              label={t('addOccupant.backToRooms', 'Back to Rooms')}
              onPress={handleBackToRooms}
              variant="secondary"
              style={styles.continueButton}
            />
          </View>
        ) : null}

        <Controller
          name="fullName"
          control={detailsMethods.control}
          render={({ field }) => (
            <TextField
              label={t('addOccupant.fullName', 'Full Name')}
              placeholder={t('addOccupant.fullNamePlaceholder', 'Enter full name')}
              value={field.value}
              onChange={field.onChange}
              error={detailsMethods.formState.errors.fullName?.message}
              testID="add-occupant-fullname-input"
            />
          )}
        />

        <Controller
          name="mobile"
          control={detailsMethods.control}
          render={({ field }) => (
            <TextField
              label={t('addOccupant.mobile', 'Mobile Number')}
              placeholder={t('addOccupant.mobilePlaceholder', '09XXXXXXXXX')}
              value={field.value}
              onChange={field.onChange}
              keyboardType="phone-pad"
              error={detailsMethods.formState.errors.mobile?.message}
              testID="add-occupant-mobile-input"
            />
          )}
        />

        <Controller
          name="emergencyContact"
          control={detailsMethods.control}
          render={({ field }) => (
            <TextField
              label={t('addOccupant.emergencyContact', 'Emergency Contact (Optional)')}
              placeholder={t('addOccupant.emergencyPlaceholder', '09XXXXXXXXX')}
              value={field.value ?? ''}
              onChange={field.onChange}
              keyboardType="phone-pad"
              error={detailsMethods.formState.errors.emergencyContact?.message}
              testID="add-occupant-emergency-input"
            />
          )}
        />

        <Controller
          name="roomId"
          control={detailsMethods.control}
          render={({ field }) => (
            <View style={styles.selectContainer}>
              <Text style={styles.selectLabel}>{t('addOccupant.room', 'Room')}</Text>
              <TouchableOpacity
                style={[
                  styles.selectButton,
                  detailsMethods.formState.errors.roomId ? styles.selectButtonError : null,
                ]}
                onPress={() => setRoomPickerOpen((open) => !open)}
                disabled={roomsStatus !== 'ready'}
                testID="add-occupant-room-select"
              >
                <Text style={styles.selectText}>
                  {rooms.find((r) => r.id === field.value)?.label ??
                    t('addOccupant.selectRoom', 'Select a room')}
                </Text>
              </TouchableOpacity>
              {roomPickerOpen && rooms.length > 0 ? (
                <View style={styles.roomPickerList}>
                  {rooms.map((r) => (
                    <TouchableOpacity
                      key={r.id}
                      style={[
                        styles.roomPickerOption,
                        field.value === r.id ? styles.roomPickerOptionActive : null,
                      ]}
                      onPress={() => {
                        field.onChange(r.id);
                        setRoomPickerOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.roomPickerOptionText,
                          field.value === r.id ? styles.roomPickerOptionTextActive : null,
                        ]}
                      >
                        {r.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
              {detailsMethods.formState.errors.roomId?.message ? (
                <Text style={styles.errorText}>
                  {detailsMethods.formState.errors.roomId.message}
                </Text>
              ) : null}
            </View>
          )}
        />

        <Controller
          name="moveInDate"
          control={detailsMethods.control}
          render={({ field }) => (
            <TextField
              label={t('addOccupant.moveInDate', 'Move-in Date (YYYY-MM-DD)')}
              placeholder="2026-12-14"
              value={field.value}
              onChange={field.onChange}
              error={detailsMethods.formState.errors.moveInDate?.message}
              testID="add-occupant-date-select"
            />
          )}
        />

        {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

        <Button
          label={t('addOccupant.continue', 'Continue')}
          onPress={detailsMethods.handleSubmit(handleDetailsSubmit)}
          disabled={roomsStatus !== 'ready'}
          variant="primary"
          style={styles.continueButton}
          testID="add-occupant-continue-button"
        />
      </Card>
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <ProgressBar current={2} total={3} stepLabels={stepLabels} testID="add-occupant-progress" />

      <Card style={styles.card} testID="add-occupant-lease-card">
        <Text style={styles.sectionTitle}>{t('addOccupant.leaseTitle', 'Lease & Deposit')}</Text>

        <View style={styles.segmentContainer}>
          <Text style={styles.segmentLabel}>{t('addOccupant.leaseLength', 'Lease Length')}</Text>
          <View style={styles.segmentButtons}>
            <Controller
              name="leaseLength"
              control={leaseMethods.control}
              render={({ field }) => (
                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    field.value === 6 ? styles.segmentButtonActive : null,
                  ]}
                  onPress={() => field.onChange(6)}
                  testID="add-occupant-lease-6"
                >
                  <Text
                    style={[
                      styles.segmentButtonText,
                      field.value === 6 ? styles.segmentButtonTextActive : null,
                    ]}
                  >
                    {t('addOccupant.6Months', '6 months')}
                  </Text>
                </TouchableOpacity>
              )}
            />
            <Controller
              name="leaseLength"
              control={leaseMethods.control}
              render={({ field }) => (
                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    field.value === 12 ? styles.segmentButtonActive : null,
                  ]}
                  onPress={() => field.onChange(12)}
                  testID="add-occupant-lease-12"
                >
                  <Text
                    style={[
                      styles.segmentButtonText,
                      field.value === 12 ? styles.segmentButtonTextActive : null,
                    ]}
                  >
                    {t('addOccupant.12Months', '12 months')}
                  </Text>
                </TouchableOpacity>
              )}
            />
            <Controller
              name="leaseLength"
              control={leaseMethods.control}
              render={({ field }) => (
                <TouchableOpacity
                  style={[
                    styles.segmentButton,
                    field.value === 'custom' ? styles.segmentButtonActive : null,
                  ]}
                  onPress={() => field.onChange('custom')}
                  testID="add-occupant-lease-custom"
                >
                  <Text
                    style={[
                      styles.segmentButtonText,
                      field.value === 'custom' ? styles.segmentButtonTextActive : null,
                    ]}
                  >
                    {t('addOccupant.custom', 'Custom')}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>

        <Controller
          name="rentCentavos"
          control={leaseMethods.control}
          render={({ field }) => (
            <TextField
              label={t('addOccupant.monthlyRent', 'Monthly Rent (Centavos)')}
              placeholder={t('addOccupant.rentPlaceholder', '350000')}
              value={field.value}
              onChange={field.onChange}
              keyboardType="numeric"
              error={leaseMethods.formState.errors.rentCentavos?.message}
              testID="add-occupant-rent-input"
            />
          )}
        />

        <Controller
          name="depositCentavos"
          control={leaseMethods.control}
          render={({ field }) => (
            <TextField
              label={t('addOccupant.deposit', 'Deposit (Centavos)')}
              placeholder={t('addOccupant.depositPlaceholder', '700000')}
              value={field.value}
              onChange={field.onChange}
              keyboardType="numeric"
              error={leaseMethods.formState.errors.depositCentavos?.message}
              testID="add-occupant-deposit-input"
            />
          )}
        />

        <Controller
          name="dueDay"
          control={leaseMethods.control}
          render={({ field }) => (
            <View style={styles.selectContainer}>
              <Text style={styles.selectLabel}>{t('addOccupant.dueDay', 'Due Day (1-28)')}</Text>
              <View style={styles.stepperRow} testID="add-occupant-dueday-select">
                <TouchableOpacity
                  style={styles.stepperButton}
                  onPress={() => field.onChange(Math.max(1, field.value - 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease due day"
                >
                  <Text style={styles.stepperButtonText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{String(field.value)}</Text>
                <TouchableOpacity
                  style={styles.stepperButton}
                  onPress={() => field.onChange(Math.min(28, field.value + 1))}
                  accessibilityRole="button"
                  accessibilityLabel="Increase due day"
                >
                  <Text style={styles.stepperButtonText}>+</Text>
                </TouchableOpacity>
              </View>
              {leaseMethods.formState.errors.dueDay?.message ? (
                <Text style={styles.errorText}>{leaseMethods.formState.errors.dueDay.message}</Text>
              ) : null}
            </View>
          )}
        />

        <Controller
          name="consentAccepted"
          control={leaseMethods.control}
          render={({ field }) => (
            <View style={styles.consentContainer}>
              <TouchableOpacity
                style={styles.consentCheckbox}
                onPress={() => field.onChange(!field.value)}
                testID="add-occupant-consent-checkbox"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: field.value }}
              >
                <View style={[styles.checkboxBox, field.value ? styles.checkboxBoxChecked : null]}>
                  {field.value ? <Text style={styles.checkboxCheck}>{'✓'}</Text> : null}
                </View>
                <Text style={styles.consentText}>
                  {t(
                    'addOccupant.consent',
                    'Occupant agrees to the storage of their details (Data Privacy Act compliant).'
                  )}
                </Text>
              </TouchableOpacity>
              {leaseMethods.formState.errors.consentAccepted?.message ? (
                <Text style={styles.errorText}>
                  {leaseMethods.formState.errors.consentAccepted.message}
                </Text>
              ) : null}
            </View>
          )}
        />

        <View style={styles.photoSlotsContainer}>
          <Text style={styles.photoSlotsTitle}>
            {t('addOccupant.moveInPhotos', 'Move-in Photos (Optional)')}
          </Text>
          <View style={styles.photoSlotsRow}>
            {Array.from({ length: 3 }, (_, i) => (
              <View key={i} style={styles.photoSlot}>
                <Text style={styles.photoSlotLabel}>
                  {t('addOccupant.photoSlot', 'Photo')} {i + 1}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

        <View style={styles.step2Actions}>
          <Button
            label={t('common.back', 'Back')}
            onPress={() => setStep(1)}
            disabled={submitting}
            variant="secondary"
            style={styles.step2Button}
            testID="add-occupant-back-step1-button"
          />
          <Button
            label={t('addOccupant.save', 'Save Occupant')}
            onPress={leaseMethods.handleSubmit(handleLeaseSubmit)}
            disabled={submitting}
            loading={submitting}
            variant="primary"
            style={styles.step2Button}
            testID="add-occupant-save-button"
          />
        </View>
      </Card>
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <ProgressBar current={3} total={3} stepLabels={stepLabels} testID="add-occupant-progress" />

      <Card style={styles.card} testID="add-occupant-success-card">
        <View style={styles.successHeader}>
          <Text style={styles.successIcon}>{'✓'}</Text>
          <Text style={styles.successTitle}>
            {t('addOccupant.successTitle', 'Occupant Added!')}
          </Text>
        </View>

        {saved ? (
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('addOccupant.room', 'Room')}</Text>
              <Text style={styles.summaryValue}>{saved.roomLabel}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('addOccupant.moveInDate', 'Move-in Date')}</Text>
              <Text style={styles.summaryValue}>{saved.moveInDate}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('addOccupant.monthlyRent', 'Monthly Rent')}
              </Text>
              <Text style={styles.summaryValue}>
                {'₱'}
                {(saved.rentCentavos / 100).toLocaleString('en-PH')}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {t('addOccupant.firstPaymentDue', 'First Payment Due')}
              </Text>
              <Text style={styles.summaryValue}>{saved.firstPaymentDue}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('addOccupant.depositStatus', 'Deposit')}</Text>
              <Text style={styles.summaryValue}>{t('addOccupant.depositPending', 'Pending')}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.actionButtons}>
          <Button
            label={t('addOccupant.recordDeposit', 'Record Deposit Payment')}
            onPress={handleRecordDeposit}
            variant="secondary"
            testID="add-occupant-record-deposit-button"
          />
          <Button
            label={t('addOccupant.sendSummary', 'Send Move-in Summary')}
            onPress={handleSendSummary}
            variant="primary"
            testID="add-occupant-send-summary-button"
          />
        </View>

        <Button
          label={t('addOccupant.backToRooms', 'Back to Rooms')}
          onPress={handleBackToRooms}
          variant="ghost"
          testID="add-occupant-back-button"
        />
      </Card>
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      accessibilityRole="main"
    >
      <View style={styles.content}>
        {step === 1 ? renderStep1() : null}
        {step === 2 ? renderStep2() : null}
        {step === 3 ? renderStep3() : null}
      </View>
    </KeyboardAvoidingView>
  );
};

/**
 * First payment is due the month after move-in, on the due day (capped at 28
 * to avoid short-month bugs, spec Section 5).
 */
function computeFirstPaymentDue(moveInDate: string, dueDay: number): string {
  const year = Number(moveInDate.slice(0, 4));
  const month = Number(moveInDate.slice(5, 7));
  if (Number.isNaN(year) || Number.isNaN(month)) return '';
  let dueYear = year;
  let dueMonth = month + 1;
  if (dueMonth > 12) {
    dueMonth = 1;
    dueYear += 1;
  }
  const day = Math.min(dueDay, 28);
  return `${dueYear}-${String(dueMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  card: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  selectContainer: {
    marginBottom: spacing.md,
  },
  selectLabel: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  selectButton: {
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: colors.surface,
    borderColor: colors.textMuted,
    borderWidth: 1,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    justifyContent: 'center',
  },
  selectButtonError: {
    borderColor: colors.status.overdue.text,
    backgroundColor: colors.status.overdue.bg,
  },
  selectText: {
    fontFamily: typography.font.family,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
  errorText: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    color: colors.status.overdue.text,
    marginTop: spacing.xs,
  },
  continueButton: {
    marginTop: spacing.md,
  },
  segmentContainer: {
    marginBottom: spacing.md,
  },
  segmentLabel: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  segmentButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  segmentButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: colors.background,
    borderRadius: spacing.sm,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.primary.bg,
  },
  segmentButtonText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
  segmentButtonTextActive: {
    color: colors.primary.text,
    fontWeight: typography.body.fontWeight,
  },
  consentContainer: {
    marginBottom: spacing.md,
  },
  consentCheckbox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: colors.textMuted,
    borderRadius: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxBoxChecked: {
    backgroundColor: colors.primary.bg,
    borderColor: colors.primary.bg,
  },
  checkboxCheck: {
    fontFamily: typography.font.family,
    fontSize: typography.body.fontSize,
    color: colors.primary.text,
  },
  consentText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
    flex: 1,
  },
  photoSlotsContainer: {
    marginBottom: spacing.md,
  },
  photoSlotsTitle: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  photoSlotsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  photoSlot: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: colors.background,
    borderRadius: spacing.sm,
    borderWidth: 1,
    borderColor: colors.textMuted,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoSlotLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  saveButton: {
    marginTop: spacing.md,
  },
  successHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  successIcon: {
    fontSize: 48,
    color: colors.status.paid.text,
    marginBottom: spacing.sm,
  },
  successTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
  },
  summaryCard: {
    backgroundColor: colors.background,
    borderRadius: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.textMuted,
  },
  summaryLabel: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
  },
  summaryValue: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    fontWeight: typography.body.fontWeight,
    color: colors.text,
    textAlign: 'right',
  },
  actionButtons: {
    flexDirection: 'column',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  emptyRoomsNotice: {
    marginBottom: spacing.md,
  },
  roomPickerList: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: colors.textMuted,
    borderRadius: spacing.sm,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  roomPickerOption: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  roomPickerOptionActive: {
    backgroundColor: colors.secondary.bg,
  },
  roomPickerOptionText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
  roomPickerOptionTextActive: {
    color: colors.secondary.text,
    fontWeight: typography.section.fontWeight,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.textMuted,
    borderRadius: spacing.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xs,
    minHeight: MIN_TOUCH_TARGET,
  },
  stepperButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonText: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.primary.bg,
  },
  stepperValue: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.body.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
  },
  step2Actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  step2Button: {
    flex: 1,
  },
});
