import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { LandlordsRepoImpl } from '../repos/landlords.repo';
import { useRooms } from '../hooks/useRooms';
import { AuthService } from '../services/auth';
import { initializeFirebase } from '../services/firebase';
import HomeView from './HomeView';
import type { HomeViewProps } from '../contracts/entities';

type MainTabParamList = {
  Home: undefined;
  Rooms: undefined;
  Bill: undefined;
  Receipt: undefined;
};

// P1 dashboard: occupancy comes from live rooms + active occupants. Money
// figures use each room's configured default rent until the P2 billing join
// (bills/payments watcher) lands.
export const HomeScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { auth } = useAuth();
  const { rooms, status: roomsStatus } = useRooms();
  const [needsAction, setNeedsAction] = useState<HomeViewProps['needsAction']>([]);
  const [overdue, setOverdue] = useState({ totalCentavos: 0, tenantCount: 0 });
  const [collected, setCollected] = useState({ totalCentavos: 0 });
  const [pending, setPending] = useState({ totalCentavos: 0 });
  const [occupancy, setOccupancy] = useState({ filled: 0, total: 0 });
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [retryCount, setRetryCount] = useState(0);

  const authService = useMemo(() => {
    try {
      const firebase = initializeFirebase();
      return new AuthService(firebase.auth);
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (auth.status !== 'signedIn') {
      return;
    }

    let cancelled = false;
    new LandlordsRepoImpl()
      .ensureLandlordDoc(auth.uid)
      .then((result) => {
        if (cancelled) return;
        if (result.error) {
          setStatus('error');
          return;
        }
        if (roomsStatus === 'loading') {
          return;
        }
        // Placeholder aggregation until the P2 billing repo joins bills.
        let overdueTotal = 0;
        let collectedTotal = 0;
        let pendingTotal = 0;
        const items: HomeViewProps['needsAction'] = [];

        for (const room of rooms) {
          const rent = room.defaultRentCentavos ?? 0;
          if (room.status === 'overdue') {
            overdueTotal += rent;
            pendingTotal += rent;
            items.push({
              roomLabel: room.label,
              occupantName: room.occupantName ?? '',
              daysLate: 0,
              amountCentavos: rent,
            });
          } else if (room.status === 'paid') {
            collectedTotal += rent;
          } else if (room.status !== 'vacant') {
            pendingTotal += rent;
          }
        }

        setNeedsAction(items);
        setOverdue({ totalCentavos: overdueTotal, tenantCount: items.length });
        setCollected({ totalCentavos: collectedTotal });
        setPending({ totalCentavos: pendingTotal });
        setOccupancy({
          filled: rooms.filter((r) => r.status !== 'vacant').length,
          total: rooms.length,
        });
        setStatus(roomsStatus === 'empty' && rooms.length === 0 ? 'empty' : 'ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [auth, rooms, roomsStatus, retryCount]);

  const handleSendReminder = useCallback(
    (item: HomeViewProps['needsAction'][number]) => {
      Alert.alert(
        t('home.sendReminder', 'Send reminder'),
        `${item.roomLabel}: reminder sharing lands in Billing (P2).`
      );
    },
    [t]
  );

  const handleMarkPaid = useCallback(
    (item: HomeViewProps['needsAction'][number]) => {
      Alert.alert(
        t('home.markPaid', 'Mark paid'),
        `${item.roomLabel}: payment recording lands in Billing (P2).`
      );
    },
    [t]
  );

  const handleAddRoom = useCallback(() => {
    navigation.navigate('Rooms');
  }, [navigation]);

  const handleRetry = useCallback(() => {
    setStatus('loading');
    setRetryCount((c) => c + 1);
  }, []);

  const handleSignOut = useCallback(() => {
    if (!authService) return;
    Alert.alert(t('common.signOut', 'Sign out'), 'Are you sure you want to sign out?', [
      { text: t('common.cancel', 'Cancel'), style: 'cancel' },
      {
        text: t('common.signOut', 'Sign out'),
        style: 'destructive',
        onPress: () => {
          void authService.signOut();
        },
      },
    ]);
  }, [authService, t]);

  return (
    <HomeView
      status={status}
      monthLabel={new Date().toLocaleString('en-PH', { month: 'long', year: 'numeric' })}
      overdue={overdue}
      collected={collected}
      pending={pending}
      needsAction={needsAction}
      occupancy={occupancy}
      onSendReminder={handleSendReminder}
      onMarkPaid={handleMarkPaid}
      onAddRoom={handleAddRoom}
      onRetry={handleRetry}
      onSignOut={handleSignOut}
      testID="home-screen"
    />
  );
};
