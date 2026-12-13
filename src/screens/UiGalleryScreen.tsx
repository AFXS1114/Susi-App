import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Button from '../components/Button';
import TextField from '../components/TextField';
import Card from '../components/Card';
import StatusPill from '../components/StatusPill';
import FilterChip from '../components/FilterChip';
import ProgressBar from '../components/ProgressBar';
import OccupancyBar from '../components/OccupancyBar';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { colors, spacing, typography } from '../theme/tokens';
import {
  homeViewSuccess,
  homeViewLoading,
  homeViewEmpty,
  homeViewError,
  roomsViewSuccess,
  roomsViewLoading,
  roomsViewEmpty,
  roomDetailViewSuccess,
  roomDetailViewLoading,
  meterReadingViewSuccess,
  receiptViewSuccess,
  offlineIndicatorFixture,
  rejectedWriteFixture,
  destructiveConfirmFixture,
} from '../components/fixtures';
import HomeView from './HomeView';
import RoomsView from './RoomsView';
import RoomDetailView from './RoomDetailView';
import SignUpView from './SignUpView';
import PasswordResetView from './PasswordResetView';
import EmailVerifyView from './EmailVerifyView';
import LoginView from './LoginView';
import MeterReadingView from './MeterReadingView';
import ReceiptView from './ReceiptView';

export const UiGalleryScreen: React.FC = () => {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      testID="ui-gallery-screen"
    >
      <Text style={styles.galleryTitle} allowFontScaling={true}>
        Susi UI Gallery (Dev Only)
      </Text>
      <Text style={styles.gallerySubtitle} allowFontScaling={true}>
        Comprehensive fixture states across components and screens.
      </Text>

      {/* SECTION: Atoms & Molecules */}
      <Text style={styles.sectionHeader} allowFontScaling={true}>
        1. Atoms & Molecules
      </Text>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>Button Variants</Text>
        <View style={styles.row}>
          <Button label="Primary Button" onPress={() => {}} variant="primary" />
          <Button label="Secondary Button" onPress={() => {}} variant="secondary" />
        </View>
        <View style={styles.row}>
          <Button label="Ghost Button" onPress={() => {}} variant="ghost" />
          <Button label="Loading Button" onPress={() => {}} loading={true} />
        </View>
        <View style={styles.row}>
          <Button label="Disabled Button" onPress={() => {}} disabled={true} />
        </View>
      </Card>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>TextField</Text>
        <TextField
          label="Email Address"
          placeholder="Enter email"
          value="landlord@example.com"
          onChange={() => {}}
        />
        <TextField
          label="Password with Error"
          placeholder="Enter password"
          value="123"
          onChange={() => {}}
          error="Password must be at least 6 characters"
          secureTextEntry
        />
      </Card>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>Status Pills</Text>
        <View style={styles.row}>
          <StatusPill status="paid" />
          <StatusPill status="dueSoon" />
          <StatusPill status="overdue" />
        </View>
        <View style={styles.row}>
          <StatusPill status="vacant" />
          <StatusPill status="upcoming" />
        </View>
      </Card>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>Filter Chips</Text>
        <View style={styles.row}>
          <FilterChip label="All" selected={true} onPress={() => {}} />
          <FilterChip label="Overdue" selected={false} onPress={() => {}} />
        </View>
      </Card>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>Progress Bar & Occupancy Bar</Text>
        <ProgressBar current={2} total={3} stepLabels={['Tenant', 'Lease', 'Confirm']} />
        <OccupancyBar filled={8} total={10} />
      </Card>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>Skeletons & States</Text>
        <Skeleton variant="card" count={1} />
        <EmptyState
          message="No items found"
          description="Get started by adding your first item."
          actionLabel="Add Item"
          onAction={() => {}}
        />
        <ErrorState
          title="Connection Error"
          message="Unable to reach the server. Saved locally."
          actionLabel="Retry"
          onAction={() => {}}
        />
      </Card>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>Offline Banner & Rejected Write</Text>
        <View style={styles.banner}>
          <Text style={styles.bannerText}>
            Offline mode ({offlineIndicatorFixture.pendingWrites} pending writes)
          </Text>
        </View>
        <View style={[styles.banner, styles.errorBanner]}>
          <Text style={styles.errorBannerText}>{rejectedWriteFixture.error.message}</Text>
        </View>
      </Card>

      <Card style={styles.galleryCard}>
        <Text style={styles.componentTitle}>Destructive Confirmation Dialog</Text>
        <Text style={styles.dialogTitle}>{destructiveConfirmFixture.title}</Text>
        <Text style={styles.dialogMessage}>{destructiveConfirmFixture.message}</Text>
        <View style={styles.row}>
          <Button
            label={destructiveConfirmFixture.cancelLabel}
            onPress={destructiveConfirmFixture.onCancel}
            variant="secondary"
          />
          <Button
            label={destructiveConfirmFixture.confirmLabel}
            onPress={destructiveConfirmFixture.onConfirm}
            variant="primary"
          />
        </View>
      </Card>

      {/* SECTION: Screens & Fixture States */}
      <Text style={styles.sectionHeader} allowFontScaling={true}>
        2. Screens & Fixture States
      </Text>

      {/* LoginView */}
      <Text style={styles.screenHeader}>LoginView (Success / Ready)</Text>
      <View style={styles.screenContainer}>
        <LoginView
          email="landlord@example.com"
          password="password123"
          loading={false}
          disabled={false}
          onEmailChange={() => {}}
          onPasswordChange={() => {}}
          onLogin={() => {}}
          onSignUp={() => {}}
          onForgotPassword={() => {}}
        />
      </View>

      {/* SignUpView */}
      <Text style={styles.screenHeader}>SignUpView</Text>
      <View style={styles.screenContainer}>
        <SignUpView
          email=""
          password=""
          confirmPassword=""
          loading={false}
          disabled={false}
          onEmailChange={() => {}}
          onPasswordChange={() => {}}
          onConfirmPasswordChange={() => {}}
          onSubmit={() => {}}
          onLoginPress={() => {}}
        />
      </View>

      {/* PasswordResetView */}
      <Text style={styles.screenHeader}>PasswordResetView</Text>
      <View style={styles.screenContainer}>
        <PasswordResetView
          email=""
          loading={false}
          disabled={false}
          onEmailChange={() => {}}
          onSubmit={() => {}}
          onBackPress={() => {}}
        />
      </View>

      {/* EmailVerifyView */}
      <Text style={styles.screenHeader}>EmailVerifyView</Text>
      <View style={styles.screenContainer}>
        <EmailVerifyView loading={false} disabled={false} onResend={() => {}} onLogout={() => {}} />
      </View>

      {/* HomeView States */}
      <Text style={styles.screenHeader}>HomeView - Loading</Text>
      <View style={styles.screenContainer}>
        <HomeView {...homeViewLoading} />
      </View>

      <Text style={styles.screenHeader}>HomeView - Empty</Text>
      <View style={styles.screenContainer}>
        <HomeView {...homeViewEmpty} />
      </View>

      <Text style={styles.screenHeader}>HomeView - Success / Ready</Text>
      <View style={styles.screenContainer}>
        <HomeView {...homeViewSuccess} />
      </View>

      <Text style={styles.screenHeader}>HomeView - Error</Text>
      <View style={styles.screenContainer}>
        <HomeView {...homeViewError} />
      </View>

      {/* RoomsView States */}
      <Text style={styles.screenHeader}>RoomsView - Success / Ready</Text>
      <View style={styles.screenContainer}>
        <RoomsView {...roomsViewSuccess} />
      </View>

      <Text style={styles.screenHeader}>RoomsView - Empty</Text>
      <View style={styles.screenContainer}>
        <RoomsView {...roomsViewEmpty} />
      </View>

      <Text style={styles.screenHeader}>RoomsView - Loading</Text>
      <View style={styles.screenContainer}>
        <RoomsView {...roomsViewLoading} />
      </View>

      {/* RoomDetailView States */}
      <Text style={styles.screenHeader}>RoomDetailView - Success / Ready</Text>
      <View style={styles.screenContainer}>
        <RoomDetailView {...roomDetailViewSuccess} />
      </View>

      <Text style={styles.screenHeader}>RoomDetailView - Loading</Text>
      <View style={styles.screenContainer}>
        <RoomDetailView {...roomDetailViewLoading} />
      </View>

      {/* MeterReadingView */}
      <Text style={styles.screenHeader}>MeterReadingView</Text>
      <View style={styles.screenContainer}>
        <MeterReadingView {...meterReadingViewSuccess} />
      </View>

      {/* ReceiptView */}
      <Text style={styles.screenHeader}>ReceiptView</Text>
      <View style={styles.screenContainer}>
        <ReceiptView {...receiptViewSuccess} />
      </View>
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
  galleryTitle: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  gallerySubtitle: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.section.fontSize + 2,
    fontWeight: typography.title.fontWeight,
    color: colors.primary.bg,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: colors.primary.bg,
    paddingBottom: spacing.xs,
  },
  galleryCard: {
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  componentTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
    flexWrap: 'wrap',
  },
  banner: {
    backgroundColor: colors.status.dueSoon.bg,
    padding: spacing.md,
    borderRadius: spacing.sm,
    marginBottom: spacing.sm,
  },
  bannerText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.status.dueSoon.text,
    fontWeight: typography.section.fontWeight,
  },
  errorBanner: {
    backgroundColor: colors.status.overdue.bg,
  },
  errorBannerText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.status.overdue.text,
    fontWeight: typography.section.fontWeight,
  },
  dialogTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.status.overdue.text,
    marginBottom: spacing.xs,
  },
  dialogMessage: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  screenHeader: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  screenContainer: {
    height: 600,
    borderWidth: 1,
    borderColor: colors.status.upcoming.border,
    borderRadius: spacing.md,
    overflow: 'hidden',
    backgroundColor: colors.background,
    marginBottom: spacing.lg,
  },
});

export default UiGalleryScreen;
