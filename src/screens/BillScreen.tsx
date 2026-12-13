import React, { useState, useMemo, useCallback } from 'react';
import { Alert, View, ScrollView, StyleSheet, Text } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { useRooms } from '../hooks/useRooms';
import { computeBill, formatPeso, MeterType } from '../contracts/entities';
import FilterChip from '../components/FilterChip';
import EmptyState from '../components/EmptyState';
import Skeleton from '../components/Skeleton';
import MeterReadingView from './MeterReadingView';
import { colors, spacing, typography } from '../theme/tokens';

type MainTabParamList = {
  Home: undefined;
  Rooms: undefined;
  Bill: { roomId?: string } | undefined;
  Receipt: undefined;
};

const DEFAULT_ELECTRICITY_RATE = 1250; // ₱12.50/kWh
const DEFAULT_WATER_RATE = 3000; // ₱30.00/unit

export const BillScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const route = useRoute<RouteProp<MainTabParamList, 'Bill'>>();
  const { rooms, status } = useRooms();

  const [selectedRoomId, setSelectedRoomId] = useState<string>(route.params?.roomId ?? '');
  const [elecInput, setElecInput] = useState('0');
  const [waterInput, setWaterInput] = useState('0');
  const [elecReset, setElecReset] = useState(false);
  const [waterReset, setWaterReset] = useState(false);

  const activeRoom = useMemo(() => {
    if (rooms.length === 0) return undefined;
    return rooms.find((r) => r.id === selectedRoomId) ?? rooms[0];
  }, [rooms, selectedRoomId]);

  const rentCentavos = activeRoom?.defaultRentCentavos ?? 350000;

  const computation = useMemo(() => {
    const elecCurrent = /^\d+$/.test(elecInput) ? Number(elecInput) : 0;
    const waterCurrent = /^\d+$/.test(waterInput) ? Number(waterInput) : 0;
    try {
      return computeBill({
        rentCentavos,
        electricity: {
          previousValue: 0,
          currentValue: elecCurrent,
          rateCentavosPerUnit: DEFAULT_ELECTRICITY_RATE,
          meterReset: elecReset,
        },
        water: {
          previousValue: 0,
          currentValue: waterCurrent,
          rateCentavosPerUnit: DEFAULT_WATER_RATE,
          meterReset: waterReset,
        },
      });
    } catch {
      return {
        electricityCentavos: 0,
        waterCentavos: 0,
        totalCentavos: rentCentavos,
      };
    }
  }, [rentCentavos, elecInput, waterInput, elecReset, waterReset]);

  const handleReadingChange = useCallback((type: MeterType, value: string) => {
    const digitsOnly = value.replace(/[^0-9]/g, '');
    if (type === 'electricity') {
      setElecInput(digitsOnly);
    } else {
      setWaterInput(digitsOnly);
    }
  }, []);

  const handleToggleReset = useCallback((type: MeterType) => {
    if (type === 'electricity') {
      setElecReset((prev) => !prev);
    } else {
      setWaterReset((prev) => !prev);
    }
  }, []);

  const handleSave = useCallback(() => {
    Alert.alert(
      t('bill.summary', 'Bill Summary'),
      `${activeRoom?.label ?? 'Room'}: ${formatPeso(computation.totalCentavos)} computed. Full Firestore billing persistence lands in P2.`
    );
  }, [activeRoom?.label, computation.totalCentavos, t]);

  if (status === 'loading') {
    return (
      <View style={styles.stateContainer}>
        <Skeleton variant="card" count={3} testID="bill-skeleton" />
      </View>
    );
  }

  if (!activeRoom) {
    return (
      <View style={styles.stateContainer}>
        <EmptyState
          message={t('rooms.emptyTitle', 'No rooms yet')}
          description={t('home.emptyMessage', 'Track rent, electricity, and water in one place.')}
          actionLabel={t('rooms.addRoom', 'Add Room')}
          onAction={() => navigation.navigate('Rooms')}
          testID="bill-empty-state"
        />
      </View>
    );
  }

  return (
    <View style={styles.wrapper} testID="bill-screen">
      {rooms.length > 1 ? (
        <View style={styles.roomSelectorContainer}>
          <Text style={styles.roomSelectorLabel} allowFontScaling={true}>
            {t('rooms.title', 'Rooms')}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.roomChipsRow}
          >
            {rooms.map((r) => (
              <FilterChip
                key={r.id}
                label={r.label}
                selected={r.id === activeRoom.id}
                onPress={() => setSelectedRoomId(r.id)}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <MeterReadingView
        roomLabel={activeRoom.label}
        occupantName={activeRoom.occupantName ?? t('rooms.noTenant', 'No tenant')}
        meters={[
          {
            type: 'electricity',
            previousValue: 0,
            currentValueInput: elecInput,
            rateLabel: `${formatPeso(DEFAULT_ELECTRICITY_RATE)}/unit`,
            computedChargeLabel: formatPeso(computation.electricityCentavos),
            meterReset: elecReset,
          },
          {
            type: 'water',
            previousValue: 0,
            currentValueInput: waterInput,
            rateLabel: `${formatPeso(DEFAULT_WATER_RATE)}/unit`,
            computedChargeLabel: formatPeso(computation.waterCentavos),
            meterReset: waterReset,
          },
        ]}
        summary={{
          rentCentavos,
          electricityCentavos: computation.electricityCentavos,
          waterCentavos: computation.waterCentavos,
          totalCentavos: computation.totalCentavos,
        }}
        onReadingChange={handleReadingChange}
        onToggleReset={handleToggleReset}
        onSave={handleSave}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  stateContainer: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.screen,
  },
  roomSelectorContainer: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
  },
  roomSelectorLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  roomChipsRow: {
    gap: spacing.xs,
    paddingBottom: spacing.xs,
  },
});

export default BillScreen;
