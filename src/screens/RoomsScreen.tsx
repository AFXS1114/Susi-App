import React, { useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useRooms } from '../hooks/useRooms';
import RoomsView from './RoomsView';
import Button from '../components/Button';
import Card from '../components/Card';
import TextField from '../components/TextField';
import { colors, spacing, typography } from '../theme/tokens';
import type { RoomsViewProps } from '../contracts/entities';

type MainStackParamList = {
  MainTabs: undefined;
  RoomDetail: { roomId: string };
  AddOccupant: { roomId?: string };
};

export const RoomsScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { rooms, status, createRoom } = useRooms();
  const [filter, setFilter] = useState<RoomsViewProps['filter']>('all');

  const [modalVisible, setModalVisible] = useState(false);
  const [roomLabel, setRoomLabel] = useState('');
  const [propertyLabel, setPropertyLabel] = useState('');
  const [defaultRentPesos, setDefaultRentPesos] = useState('');
  const [labelError, setLabelError] = useState<string | undefined>();
  const [rentError, setRentError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const filteredRooms = rooms.filter((room) => {
    if (filter === 'all') return true;
    if (filter === 'vacant') return room.status === 'vacant';
    return room.status === filter;
  });

  const handleFilterChange = useCallback((newFilter: RoomsViewProps['filter']) => {
    setFilter(newFilter);
  }, []);

  const handleRoomPress = useCallback(
    (roomId: string) => {
      navigation.navigate('RoomDetail', { roomId });
    },
    [navigation]
  );

  const handleOpenAddRoom = useCallback(() => {
    setRoomLabel('');
    setPropertyLabel('');
    setDefaultRentPesos('');
    setLabelError(undefined);
    setRentError(undefined);
    setSubmitError(undefined);
    setModalVisible(true);
  }, []);

  const handleCloseAddRoom = useCallback(() => {
    if (saving) return;
    setModalVisible(false);
  }, [saving]);

  const handleSaveRoom = useCallback(async () => {
    const trimmedLabel = roomLabel.trim();
    const trimmedProperty = propertyLabel.trim();
    const trimmedRent = defaultRentPesos.trim();

    let valid = true;
    if (!trimmedLabel) {
      setLabelError(t('rooms.roomLabelRequired', 'Room label is required'));
      valid = false;
    } else if (trimmedLabel.length > 64) {
      setLabelError('Room label must be 64 characters or less');
      valid = false;
    } else {
      setLabelError(undefined);
    }

    let rentCentavos: number | undefined;
    if (trimmedRent.length > 0) {
      if (!/^\d+(\.\d{1,2})?$/.test(trimmedRent)) {
        setRentError(t('rooms.invalidRent', 'Enter a valid non-negative rent amount'));
        valid = false;
      } else {
        rentCentavos = Math.round(Number(trimmedRent) * 100);
        setRentError(undefined);
      }
    } else {
      setRentError(undefined);
    }

    if (!valid) return;

    setSaving(true);
    setSubmitError(undefined);
    const result = await createRoom({
      label: trimmedLabel,
      propertyLabel: trimmedProperty || undefined,
      defaultRentCentavos: rentCentavos,
    });
    setSaving(false);

    if (result.error) {
      setSubmitError(result.error.message);
      return;
    }

    setModalVisible(false);
  }, [roomLabel, propertyLabel, defaultRentPesos, createRoom, t]);

  return (
    <View style={styles.wrapper}>
      <RoomsView
        status={status}
        filter={filter}
        rooms={filteredRooms.map((r) => ({
          id: r.id,
          label: r.label,
          status: r.status,
          occupantName: r.occupantName,
          dueDate: r.dueDate,
        }))}
        onFilterChange={handleFilterChange}
        onRoomPress={handleRoomPress}
        onAddRoom={handleOpenAddRoom}
        testID="rooms-screen"
      />

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleCloseAddRoom}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <Card style={styles.modalCard} testID="add-room-modal-card">
              <Text style={styles.modalTitle} allowFontScaling={true}>
                {t('rooms.addRoom', 'Add Room')}
              </Text>

              <TextField
                label={t('rooms.roomLabel', 'Room Label')}
                placeholder={t('rooms.roomLabelPlaceholder', 'e.g. Room 1')}
                value={roomLabel}
                onChange={setRoomLabel}
                error={labelError}
                disabled={saving}
                testID="add-room-label-input"
              />

              <TextField
                label={t('rooms.propertyLabel', 'Property Label (Optional)')}
                placeholder={t('rooms.propertyLabelPlaceholder', 'e.g. Main Building')}
                value={propertyLabel}
                onChange={setPropertyLabel}
                disabled={saving}
                testID="add-room-property-input"
              />

              <TextField
                label={t('rooms.defaultRent', 'Default Monthly Rent (₱, Optional)')}
                placeholder={t('rooms.defaultRentPlaceholder', 'e.g. 3500')}
                value={defaultRentPesos}
                onChange={setDefaultRentPesos}
                error={rentError}
                keyboardType="decimal-pad"
                disabled={saving}
                testID="add-room-rent-input"
              />

              {submitError ? (
                <Text style={styles.submitError} allowFontScaling={true}>
                  {submitError}
                </Text>
              ) : null}

              <View style={styles.modalActions}>
                <Button
                  label={t('common.cancel', 'Cancel')}
                  onPress={handleCloseAddRoom}
                  variant="secondary"
                  disabled={saving}
                  style={styles.modalButton}
                  testID="add-room-cancel-button"
                />
                <Button
                  label={t('common.save', 'Save')}
                  onPress={handleSaveRoom}
                  variant="primary"
                  loading={saving}
                  disabled={saving}
                  style={styles.modalButton}
                  testID="add-room-save-button"
                />
              </View>
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 32, 31, 0.5)',
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.screen,
  },
  modalCard: {
    padding: spacing.lg,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  modalTitle: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
    marginBottom: spacing.md,
  },
  submitError: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.status.overdue.text,
    marginBottom: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  modalButton: {
    flex: 1,
  },
});
