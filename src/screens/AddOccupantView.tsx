import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import TextField from '../components/TextField';
import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';
import { colors, spacing, typography, MIN_TOUCH_TARGET } from '../theme/tokens';
import { formatPeso } from '../contracts/entities';
import {
  AddOccupantDetailsProps,
  AddOccupantLeaseProps,
  AddOccupantSuccessProps,
} from '../contracts/entities';

export interface AddOccupantWizardProps {
  step: 1 | 2 | 3;
  details: AddOccupantDetailsProps;
  lease: AddOccupantLeaseProps;
  success: AddOccupantSuccessProps;
  onStepChange: (step: 1 | 2 | 3) => void;
  testID?: string;
}

export const AddOccupantView: React.FC<AddOccupantWizardProps> = ({
  step,
  details,
  lease,
  success,
  onStepChange,
  testID,
}) => {
  const { t } = useTranslation();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      testID={testID}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle} allowFontScaling={true} accessibilityLiveRegion="polite">
          {t('addOccupant.title', 'Add Occupant')}
        </Text>
      </View>

      {/* Progress bar across 3 steps */}
      <ProgressBar
        current={step}
        total={3}
        stepLabels={[
          t('addOccupant.step1', 'Details'),
          t('addOccupant.step2', 'Lease'),
          t('addOccupant.step3', 'Confirm'),
        ]}
        testID="add-occupant-progress-bar"
      />

      {step === 1 && (
        <Card style={styles.card} testID="add-occupant-step1-card">
          <Text style={styles.sectionTitle} allowFontScaling={true}>
            {t('addOccupant.step1Title', 'Occupant Details')}
          </Text>
          <TextField
            label={t('addOccupant.fullName', 'Full Name')}
            placeholder={t('addOccupant.fullNamePlaceholder', 'Enter full name')}
            value={details.values.fullName}
            onChange={(val: string) => details.onChange('fullName', val)}
            testID="add-occupant-fullname-input"
          />
          <TextField
            label={t('addOccupant.mobile', 'Mobile Number')}
            placeholder={t('addOccupant.mobilePlaceholder', '09123456789')}
            value={details.values.mobile}
            onChange={(val: string) => details.onChange('mobile', val)}
            testID="add-occupant-mobile-input"
          />
          <TextField
            label={t('addOccupant.emergencyContact', 'Emergency Contact (Optional)')}
            placeholder={t('addOccupant.mobilePlaceholder', '09123456789')}
            value={details.values.emergencyContact}
            onChange={(val: string) => details.onChange('emergencyContact', val)}
            testID="add-occupant-emergency-input"
          />
          <TextField
            label={t('addOccupant.roomLabel', 'Room Label')}
            placeholder={t('addOccupant.roomLabelPlaceholder', 'Room 1')}
            value={details.values.roomLabel}
            onChange={(val: string) => details.onChange('roomLabel', val)}
            testID="add-occupant-room-input"
          />
          <TextField
            label={t('addOccupant.moveInDate', 'Move-in Date (YYYY-MM-DD)')}
            placeholder="2024-01-15"
            value={details.values.moveInDate}
            onChange={(val: string) => details.onChange('moveInDate', val)}
            testID="add-occupant-movein-input"
          />
          <Button
            label={t('common.continue', 'Continue')}
            onPress={details.onContinue}
            variant="primary"
            style={styles.actionButton}
            testID="add-occupant-continue-btn"
          />
        </Card>
      )}

      {step === 2 && (
        <Card style={styles.card} testID="add-occupant-step2-card">
          <Text style={styles.sectionTitle} allowFontScaling={true}>
            {t('addOccupant.step2Title', 'Lease & Terms')}
          </Text>

          {/* Segmented control for lease length (6 / 12 / custom) */}
          <Text style={styles.fieldLabel} allowFontScaling={true}>
            {t('addOccupant.leaseLength', 'Lease Length')}
          </Text>
          <View style={styles.segmentedControl}>
            {([6, 12, 'custom'] as const).map((len) => (
              <TouchableOpacity
                key={String(len)}
                style={[
                  styles.segmentButton,
                  lease.values.leaseLength === len && styles.segmentButtonActive,
                ]}
                onPress={() => lease.onChange('leaseLength', len)}
                activeOpacity={0.8}
                testID={`add-occupant-lease-segment-${len}`}
              >
                <Text
                  style={[
                    styles.segmentText,
                    lease.values.leaseLength === len && styles.segmentTextActive,
                  ]}
                  allowFontScaling={true}
                >
                  {len === 'custom'
                    ? t('addOccupant.custom', 'Custom')
                    : `${len} ${t('addOccupant.months', 'months')}`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextField
            label={t('addOccupant.rentAmount', 'Monthly Rent (Centavos / Amount)')}
            placeholder="350000"
            value={lease.values.rentCentavos}
            onChange={(val: string) => lease.onChange('rentCentavos', val)}
            testID="add-occupant-rent-input"
          />
          <TextField
            label={t('addOccupant.depositAmount', 'Security Deposit')}
            placeholder="100000"
            value={lease.values.depositCentavos}
            onChange={(val: string) => lease.onChange('depositCentavos', val)}
            testID="add-occupant-deposit-input"
          />

          {/* Consent Checkbox */}
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => lease.onChange('consentAccepted', !lease.values.consentAccepted)}
            activeOpacity={0.8}
            testID="add-occupant-consent-checkbox"
          >
            <View
              style={[styles.checkbox, lease.values.consentAccepted && styles.checkboxChecked]}
            />
            <Text style={styles.checkboxLabel} allowFontScaling={true}>
              {t(
                'addOccupant.consentText',
                'Tenant consents to data collection in accordance with Data Privacy Act.'
              )}
            </Text>
          </TouchableOpacity>

          {/* 3 Disabled Photo Slots */}
          <Text style={styles.fieldLabel} allowFontScaling={true}>
            {t('addOccupant.photoSlotsTitle', 'Move-in Photo Slots (3 required)')}
          </Text>
          <View style={styles.photoSlotsRow}>
            {[0, 1, 2].map((idx) => (
              <View key={idx} style={styles.photoSlot} testID={`add-occupant-photo-slot-${idx}`}>
                <Text style={styles.photoSlotText} allowFontScaling={true}>
                  {t('addOccupant.photoSlot', 'Photo')} {idx + 1}
                </Text>
              </View>
            ))}
          </View>

          <Button
            label={t('common.save', 'Save & Complete')}
            onPress={lease.onSave}
            variant="primary"
            style={styles.actionButton}
            testID="add-occupant-save-btn"
          />
        </Card>
      )}

      {step === 3 && (
        <Card style={styles.card} testID="add-occupant-step3-card">
          <Text style={styles.sectionTitle} allowFontScaling={true}>
            {t('addOccupant.successTitle', 'Occupant Added Successfully!')}
          </Text>
          <View style={styles.successDetails}>
            <Text style={styles.successText} allowFontScaling={true}>
              {t('addOccupant.room', 'Room')}: {success.roomLabel}
            </Text>
            <Text style={styles.successText} allowFontScaling={true}>
              {t('addOccupant.moveIn', 'Move-in Date')}: {success.moveInDate}
            </Text>
            <Text style={styles.successText} allowFontScaling={true}>
              {t('addOccupant.rent', 'Rent')}: {formatPeso(success.rentCentavos)}
            </Text>
            <Text style={styles.successText} allowFontScaling={true}>
              {t('addOccupant.firstDue', 'First Payment Due')}: {success.firstPaymentDue}
            </Text>
          </View>

          <Button
            label={t('addOccupant.recordDeposit', 'Record Deposit')}
            onPress={success.onRecordDeposit}
            variant="primary"
            style={styles.actionButton}
            testID="add-occupant-record-deposit-btn"
          />
          <Button
            label={t('addOccupant.sendSummary', 'Send Summary via SMS')}
            onPress={success.onSendSummary}
            variant="secondary"
            style={styles.actionButton}
            testID="add-occupant-send-summary-btn"
          />
          <Button
            label={t('addOccupant.backToRooms', 'Back to Rooms')}
            onPress={success.onBackToRooms}
            variant="ghost"
            style={styles.actionButton}
            testID="add-occupant-back-rooms-btn"
          />
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    padding: spacing.screen,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.md,
  },
  headerTitle: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
  },
  card: {
    padding: spacing.lg,
  },
  sectionTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginBottom: spacing.md,
  },
  fieldLabel: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: spacing.sm,
    padding: 4,
    marginBottom: spacing.md,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: spacing.xs,
  },
  segmentButtonActive: {
    backgroundColor: colors.surface,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  segmentText: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  segmentTextActive: {
    color: colors.text,
    fontWeight: typography.section.fontWeight,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET,
    marginVertical: spacing.sm,
    gap: spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: colors.textMuted,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary.bg,
    borderColor: colors.primary.bg,
  },
  checkboxLabel: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
    flex: 1,
  },
  photoSlotsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  photoSlot: {
    flex: 1,
    height: 80,
    backgroundColor: colors.background,
    borderRadius: spacing.sm,
    borderWidth: 1,
    borderColor: colors.status.upcoming.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoSlotText: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  actionButton: {
    marginTop: spacing.md,
  },
  successDetails: {
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: spacing.sm,
    marginBottom: spacing.lg,
    gap: spacing.xs,
  },
  successText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
});

export default AddOccupantView;
