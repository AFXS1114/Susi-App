import React, { useCallback, useLayoutEffect } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useRooms } from '../hooks/useRooms';
import { useOccupants } from '../hooks/useOccupants';
import RoomDetailView from './RoomDetailView';
import type { RoomStatus } from '../contracts/entities';

type MainStackParamList = {
  MainTabs:
    { screen?: 'Home' | 'Rooms' | 'Bill' | 'Receipt'; params?: { roomId?: string } } | undefined;
  RoomDetail: { roomId: string };
  AddOccupant: { roomId?: string };
};

export const RoomDetailScreen: React.FC<{ roomId?: string }> = ({ roomId: propRoomId }) => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<MainStackParamList, 'RoomDetail'>>();
  const roomId = propRoomId ?? route.params?.roomId ?? '';

  const { auth } = useAuth();
  const { rooms, status: roomsStatus } = useRooms();
  const { occupants, status: occupantsStatus } = useOccupants(roomId);

  const room = rooms.find((r) => r.id === roomId);
  const occupant = occupants[0];

  useLayoutEffect(() => {
    if (room?.label) {
      navigation.setOptions({ title: room.label });
    }
  }, [navigation, room?.label]);

  const status: 'loading' | 'ready' | 'empty' | 'error' =
    roomsStatus === 'loading' ? 'loading' : !room ? 'empty' : occupantsStatus;

  const handleBack = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const handleSendReminder = useCallback(() => {
    Alert.alert(
      t('roomDetail.sendReminder', 'Send Reminder'),
      'Reminder sharing via SMS/Messenger lands in Billing (P2).'
    );
  }, [t]);

  const handleMarkPaid = useCallback(() => {
    Alert.alert(
      t('roomDetail.markPaid', 'Mark Paid'),
      'Recording payments and generating receipts lands in Billing (P2).'
    );
  }, [t]);

  const handleMoveInPhotos = useCallback(() => {
    if (occupant) {
      Alert.alert(
        t('roomDetail.moveInPhotos', 'Move-in Photos'),
        'Move-in photo uploads are deferred until Cloud Storage is enabled.'
      );
      return;
    }
    navigation.navigate('AddOccupant', { roomId });
  }, [navigation, occupant, roomId, t]);

  const handleMeterReadings = useCallback(() => {
    navigation.navigate('MainTabs', { screen: 'Bill', params: { roomId } });
  }, [navigation, roomId]);

  if (auth.status !== 'signedIn' || (!room && roomsStatus !== 'loading')) {
    return (
      <RoomDetailView
        status="empty"
        room={{
          id: roomId,
          label: room?.label ?? '',
          status: (room?.status ?? 'vacant') as RoomStatus,
        }}
        paymentHistory={[]}
        onSendReminder={handleSendReminder}
        onMarkPaid={handleMarkPaid}
        onMoveInPhotos={handleMoveInPhotos}
        onMeterReadings={handleMeterReadings}
        onBack={handleBack}
        testID="room-detail-screen"
      />
    );
  }

  return (
    <RoomDetailView
      status={status}
      room={{
        id: room?.id ?? roomId,
        label: room?.label ?? '',
        status: (room?.status ?? 'vacant') as RoomStatus,
      }}
      occupant={
        occupant
          ? {
              fullName: occupant.fullName,
              mobile: occupant.mobile,
              rentCentavos: room?.defaultRentCentavos ?? 0,
              dueDay: 0,
              leaseDates: occupant.moveInDate
                ? `${occupant.moveInDate} - ${addMonthsIso(occupant.moveInDate, 12)}`
                : '',
              depositHeld: 0,
            }
          : undefined
      }
      paymentHistory={[]}
      onSendReminder={handleSendReminder}
      onMarkPaid={handleMarkPaid}
      onMoveInPhotos={handleMoveInPhotos}
      onMeterReadings={handleMeterReadings}
      onBack={handleBack}
      testID="room-detail-screen"
    />
  );
};

/**
 * ISO-date month arithmetic (moveIn + N months) without timezone/UTC traps.
 * Uses the contract's default lease length (12 months) until the lease join.
 */
function addMonthsIso(isoDate: string, months: number): string {
  const year = Number(isoDate.slice(0, 4));
  const month = Number(isoDate.slice(5, 7));
  if (Number.isNaN(year) || Number.isNaN(month)) return '';
  const total = month - 1 + months;
  const newYear = year + Math.floor(total / 12);
  const newMonth = (total % 12) + 1;
  return `${newYear}-${String(newMonth).padStart(2, '0')}-01`;
}
