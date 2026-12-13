import React, { useCallback } from 'react';
import { Alert, Share, View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { useRooms } from '../hooks/useRooms';
import EmptyState from '../components/EmptyState';
import Skeleton from '../components/Skeleton';
import ReceiptView from './ReceiptView';
import { colors, spacing } from '../theme/tokens';
import { formatPeso } from '../contracts/entities';

type MainTabParamList = {
  Home: undefined;
  Rooms: undefined;
  Bill: undefined;
  Receipt: undefined;
};

export const ReceiptScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { rooms, status } = useRooms();

  const occupiedRoom = rooms.find((r) => r.status !== 'vacant' && r.occupantName);
  const tenantName = occupiedRoom?.occupantName ?? '';
  const rentCentavos = occupiedRoom?.defaultRentCentavos ?? 350000;

  const handleShareMessenger = useCallback(async () => {
    try {
      await Share.share({
        message: `Susi Receipt — ${tenantName}: ${formatPeso(rentCentavos)}`,
      });
    } catch {
      Alert.alert(t('common.error', 'Something went wrong. Please try again.'));
    }
  }, [tenantName, rentCentavos, t]);

  const handleShareSms = useCallback(() => {
    Alert.alert(
      t('receipt.shareSms', 'Send via SMS'),
      'SMS composer integration with recorded payments lands in Billing (P2).'
    );
  }, [t]);

  const handleSaveImage = useCallback(() => {
    Alert.alert(
      t('receipt.saveImage', 'Save as image'),
      'Receipt image capture & sharing lands in Billing (P2).'
    );
  }, [t]);

  if (status === 'loading') {
    return (
      <View style={styles.stateContainer}>
        <Skeleton variant="card" count={3} testID="receipt-skeleton" />
      </View>
    );
  }

  if (!occupiedRoom) {
    return (
      <View style={styles.stateContainer}>
        <EmptyState
          message={t('roomDetail.noHistory', 'No payment history yet.')}
          description={t('rooms.emptyMessage', 'Add a room and an occupant to preview receipts.')}
          actionLabel={t('tabs.rooms', 'Rooms')}
          onAction={() => navigation.navigate('Rooms')}
          testID="receipt-empty-state"
        />
      </View>
    );
  }

  return (
    <ReceiptView
      tenantName={tenantName}
      status="success"
      paidAt={new Date().toISOString()}
      lines={[{ label: `${occupiedRoom.label} Rent`, amountCentavos: rentCentavos }]}
      totalCentavos={rentCentavos}
      onShareMessenger={handleShareMessenger}
      onShareSms={handleShareSms}
      onSaveImage={handleSaveImage}
      testID="receipt-screen"
    />
  );
};

const styles = StyleSheet.create({
  stateContainer: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.screen,
  },
});

export default ReceiptScreen;
