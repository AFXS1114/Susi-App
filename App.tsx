import { StrictMode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTranslation } from 'react-i18next';
import './src/i18n'; // Synchronously initializes i18n
import { AppProvider } from './src/context/AppContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { colors, spacing, typography } from './src/theme/tokens';
import { LoginScreen } from './src/screens/LoginScreen';
import { SignUpScreen } from './src/screens/SignUpScreen';
import { VerifyScreen } from './src/screens/VerifyScreen';
import { PasswordResetScreen } from './src/screens/PasswordResetScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { RoomsScreen } from './src/screens/RoomsScreen';
import { RoomDetailScreen } from './src/screens/RoomDetailScreen';
import { AddOccupantScreen } from './src/screens/AddOccupantScreen';
import { BillScreen } from './src/screens/BillScreen';
import { ReceiptScreen } from './src/screens/ReceiptScreen';

export const APP_NAME = 'Susi';

// Auth Stack Navigator
const AuthStack = createNativeStackNavigator();

// Main Tab Navigator
const Tab = createBottomTabNavigator();

// Main Stack Navigator (for RoomDetail and AddOccupant which need params)
export type MainStackParamList = {
  MainTabs: undefined;
  RoomDetail: { roomId: string };
  AddOccupant: { roomId?: string };
};
const MainStack = createNativeStackNavigator<MainStackParamList>();

function TabIcon({ name, color }: { name: 'home' | 'rooms' | 'bill' | 'receipt'; color: string }) {
  if (name === 'home') {
    return (
      <View style={styles.iconBox}>
        <View style={[styles.homeRoof, { borderColor: color }]} />
        <View style={[styles.homeBody, { borderColor: color }]} />
      </View>
    );
  }
  if (name === 'rooms') {
    return (
      <View style={styles.iconGrid}>
        <View style={[styles.gridCell, { borderColor: color }]} />
        <View style={[styles.gridCell, { borderColor: color }]} />
        <View style={[styles.gridCell, { borderColor: color }]} />
        <View style={[styles.gridCell, { borderColor: color }]} />
      </View>
    );
  }
  if (name === 'bill') {
    return (
      <View style={[styles.docIcon, { borderColor: color }]}>
        <View style={[styles.docLine, { backgroundColor: color }]} />
        <View style={[styles.docLineShort, { backgroundColor: color }]} />
      </View>
    );
  }
  return (
    <View style={[styles.docIcon, { borderColor: color }]}>
      <View style={[styles.receiptCheck, { borderColor: color }]} />
    </View>
  );
}

function AuthStackNavigator() {
  return (
    <SafeAreaView style={styles.safeTop} edges={['top']}>
      <AuthStack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <AuthStack.Screen name="Login" component={LoginScreen} />
        <AuthStack.Screen name="SignUp" component={SignUpScreen} />
        <AuthStack.Screen name="Verify" component={VerifyScreen} />
        <AuthStack.Screen name="PasswordReset" component={PasswordResetScreen} />
      </AuthStack.Navigator>
    </SafeAreaView>
  );
}

function MainTabNavigator() {
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.safeTop} edges={['top']}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary.bg,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.background,
            height: 64,
            paddingTop: spacing.xxs,
            paddingBottom: spacing.xs,
          },
          tabBarLabelStyle: {
            fontFamily: typography.caption.fontFamily,
            fontSize: typography.caption.fontSize,
            fontWeight: typography.section.fontWeight,
          },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            title: t('tabs.home', 'Home'),
            tabBarIcon: ({ color }) => <TabIcon name="home" color={color} />,
          }}
        />
        <Tab.Screen
          name="Rooms"
          component={RoomsScreen}
          options={{
            title: t('tabs.rooms', 'Rooms'),
            tabBarIcon: ({ color }) => <TabIcon name="rooms" color={color} />,
          }}
        />
        <Tab.Screen
          name="Bill"
          component={BillScreen}
          options={{
            title: t('tabs.bill', 'Bill'),
            tabBarIcon: ({ color }) => <TabIcon name="bill" color={color} />,
          }}
        />
        <Tab.Screen
          name="Receipt"
          component={ReceiptScreen}
          options={{
            title: t('tabs.receipt', 'Receipt'),
            tabBarIcon: ({ color }) => <TabIcon name="receipt" color={color} />,
          }}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
}

function MainStackNavigator() {
  return (
    <MainStack.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTitleStyle: {
          fontFamily: typography.title.fontFamily,
          fontSize: typography.section.fontSize,
          fontWeight: typography.title.fontWeight,
          color: colors.text,
        },
        headerTintColor: colors.primary.bg,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <MainStack.Screen
        name="MainTabs"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <MainStack.Screen
        name="RoomDetail"
        component={RoomDetailScreen}
        options={{ title: 'Room Detail' }}
      />
      <MainStack.Screen
        name="AddOccupant"
        component={AddOccupantScreen}
        options={{ title: 'Add Occupant' }}
      />
    </MainStack.Navigator>
  );
}

function AppNavigator() {
  const { auth } = useAuth();

  if (auth.status === 'idle') {
    return (
      <View style={styles.loadingSplash}>
        <Text style={styles.splashTitle}>{APP_NAME}</Text>
        <ActivityIndicator size="large" color={colors.primary.bg} />
      </View>
    );
  }

  if (auth.status === 'unverified') {
    return (
      <SafeAreaView style={styles.safeTop} edges={['top']}>
        <VerifyScreen />
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer>
      {auth.status === 'signedIn' ? <MainStackNavigator /> : <AuthStackNavigator />}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <StrictMode>
      <SafeAreaProvider>
        <AppProvider>
          <AuthProvider>
            <SafeAreaView style={styles.container} edges={['right', 'bottom', 'left']}>
              <AppNavigator />
            </SafeAreaView>
          </AuthProvider>
        </AppProvider>
      </SafeAreaProvider>
    </StrictMode>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  safeTop: { flex: 1, backgroundColor: colors.background },
  loadingSplash: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    gap: spacing.md,
  },
  splashTitle: {
    fontFamily: typography.heroNumber.fontFamily,
    fontSize: typography.heroNumber.fontSize,
    fontWeight: typography.heroNumber.fontWeight,
    color: colors.text,
  },
  iconBox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeRoof: {
    width: 12,
    height: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  homeBody: {
    width: 14,
    height: 9,
    borderWidth: 2,
    borderTopWidth: 0,
  },
  iconGrid: {
    width: 20,
    height: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'space-between',
    padding: 1,
  },
  gridCell: {
    width: 8,
    height: 8,
    borderWidth: 2,
    borderRadius: 2,
  },
  docIcon: {
    width: 16,
    height: 20,
    borderWidth: 2,
    borderRadius: 3,
    paddingHorizontal: 2,
    justifyContent: 'center',
    gap: 3,
  },
  docLine: {
    height: 2,
    width: '100%',
    borderRadius: 1,
  },
  docLineShort: {
    height: 2,
    width: '70%',
    borderRadius: 1,
  },
  receiptCheck: {
    width: 8,
    height: 5,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '-45deg' }],
    alignSelf: 'center',
  },
});
