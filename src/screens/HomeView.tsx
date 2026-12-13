// HomeView presentational component (typed props)
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import OccupancyBar from '../components/OccupancyBar';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { colors, spacing, typography, MIN_TOUCH_TARGET, radius } from '../theme/tokens';
import { HomeViewProps, formatPeso } from '../contracts/entities';

const HomeView: React.FC<HomeViewProps> = ({
  status,
  monthLabel,
  overdue,
  collected,
  pending,
  needsAction,
  occupancy,
  onSendReminder,
  onMarkPaid,
  onAddRoom,
  onRetry,
  onSignOut,
  testID,
}) => {
  const { t } = useTranslation();

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return <Skeleton variant="card" count={4} testID="home-skeleton" />;
      case 'empty':
        return (
          <EmptyState
            message={t('home.emptyTitle', 'No rooms yet')}
            description={t('home.emptyMessage', 'Track rent, electricity, and water in one place.')}
            actionLabel={t('home.addRoom', 'Add your first room')}
            onAction={onAddRoom ?? (() => {})}
            testID="home-empty-state"
          />
        );
      case 'error':
        return (
          <ErrorState
            title={t('home.errorTitle', "Can't reach the server")}
            message={t('home.errorMessage', 'Saved on this phone, will sync later.')}
            actionLabel={t('home.retry', 'Try again')}
            onAction={onRetry ?? (() => {})}
            testID="home-error-state"
          />
        );
      case 'ready':
        return (
          <View testID="home-ready-state">
            {/* Overdue hero card - biggest element */}
            <View style={styles.overdueHeroCard} testID="home-overdue-hero">
              <Text
                style={styles.heroNumber}
                allowFontScaling={true}
                accessibilityLiveRegion="polite"
              >
                {overdue.tenantCount}
              </Text>
              <Text
                style={styles.heroLabel}
                allowFontScaling={true}
                accessibilityLiveRegion="polite"
              >
                {t('home.overdueTitle', 'Overdue')}
              </Text>
              <Text
                style={styles.heroAmount}
                allowFontScaling={true}
                accessibilityLiveRegion="polite"
              >
                {formatPeso(overdue.totalCentavos)}
              </Text>
            </View>

            {/* Collected and Pending cards */}
            <View style={styles.summaryCardsContainer}>
              <Card style={styles.summaryCard} testID="home-collected-card">
                <Text
                  style={styles.summaryLabel}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {t('home.collected', 'Collected')}
                </Text>
                <Text
                  style={[styles.summaryAmount, { color: colors.status.paid.text }]}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {formatPeso(collected.totalCentavos)}
                </Text>
              </Card>

              <Card style={styles.summaryCard} testID="home-pending-card">
                <Text
                  style={styles.summaryLabel}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {t('home.pending', 'Pending')}
                </Text>
                <Text
                  style={[styles.summaryAmount, { color: colors.status.dueSoon.text }]}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {formatPeso(pending.totalCentavos)}
                </Text>
              </Card>
            </View>

            {/* Needs action today section */}
            {needsAction.length > 0 && (
              <View style={styles.needsActionSection}>
                <Text
                  style={styles.needsActionTitle}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {t('home.needsActionTitle', 'Needs action today')}
                </Text>
                {needsAction.map((item, index) => (
                  <Card
                    key={`${item.roomLabel}-${item.occupantName}-${index}`}
                    style={styles.actionCard}
                  >
                    <View style={styles.actionHeader}>
                      <Text
                        style={styles.roomLabel}
                        allowFontScaling={true}
                        accessibilityLiveRegion="polite"
                      >
                        {item.roomLabel} - {item.occupantName}
                      </Text>
                      <View
                        style={styles.daysLatePill}
                        accessibilityLabel={`${item.daysLate} days late`}
                      >
                        <Text style={styles.daysLateText} allowFontScaling={true}>
                          {item.daysLate} {t('home.daysLate', 'days late')}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={styles.actionAmount}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {formatPeso(item.amountCentavos)}
                    </Text>

                    <View style={styles.actionButtons}>
                      <Button
                        label={t('home.sendReminder', 'Send reminder')}
                        onPress={() => onSendReminder(item)}
                        variant="secondary"
                        style={styles.actionButton}
                        testID="home-send-reminder-button"
                      />
                      <Button
                        label={t('home.markPaid', 'Mark paid')}
                        onPress={() => onMarkPaid(item)}
                        variant="primary"
                        style={styles.actionButton}
                        testID="home-mark-paid-button"
                      />
                    </View>
                  </Card>
                ))}
              </View>
            )}

            {/* Occupancy bar */}
            <View style={styles.occupancySection}>
              <Text
                style={styles.occupancyTitle}
                allowFontScaling={true}
                accessibilityLiveRegion="polite"
              >
                {t('home.occupancyTitle', 'Occupancy')} {occupancy.filled} / {occupancy.total}
              </Text>
              <OccupancyBar
                filled={occupancy.filled}
                total={occupancy.total}
                testID="home-occupancy-bar"
              />
            </View>
          </View>
        );
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      testID={testID}
      accessibilityRole="main"
    >
      <View style={styles.header}>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle} allowFontScaling={true} accessibilityLiveRegion="polite">
            {t('home.title', 'Monthly Collections')}
          </Text>
          <Text
            style={styles.headerSubtitle}
            allowFontScaling={true}
            accessibilityLiveRegion="polite"
          >
            {monthLabel}
          </Text>
        </View>
        {onSignOut ? (
          <TouchableOpacity
            style={styles.signOutButton}
            onPress={onSignOut}
            accessibilityRole="button"
            accessibilityLabel={t('common.signOut', 'Sign out')}
            testID="home-sign-out-button"
          >
            <Text style={styles.signOutText} allowFontScaling={true}>
              {t('common.signOut', 'Sign out')}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {renderContent()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.screen,
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
  },
  headerSubtitle: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  signOutButton: {
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.button,
    backgroundColor: colors.secondary.bg,
  },
  signOutText: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.secondary.text,
  },
  /* Overdue hero card */
  overdueHeroCard: {
    backgroundColor: colors.status.overdueHero.bg,
    borderRadius: radius.card,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  heroNumber: {
    fontFamily: typography.heroNumber.fontFamily,
    fontSize: typography.heroNumber.fontSize,
    fontWeight: typography.heroNumber.fontWeight,
    color: colors.status.overdueHero.text,
    marginBottom: spacing.xs,
  },
  heroLabel: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.status.overdueHero.text,
    marginBottom: spacing.sm,
  },
  heroAmount: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.status.overdueHero.text,
    opacity: 0.9,
  },
  /* Summary cards */
  summaryCardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  summaryCard: {
    flex: 1,
  },
  summaryLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  summaryAmount: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
  },
  /* Needs action section */
  needsActionSection: {
    marginTop: spacing.lg,
  },
  needsActionTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginBottom: spacing.md,
  },
  actionCard: {
    marginBottom: spacing.md,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  roomLabel: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    fontWeight: typography.body.fontWeight,
    color: colors.text,
    flex: 1,
  },
  daysLatePill: {
    backgroundColor: colors.status.overdue.bg,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  daysLateText: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.status.overdue.text,
  },
  actionAmount: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginBottom: spacing.md,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  /* Occupancy section */
  occupancySection: {
    marginTop: spacing.lg,
  },
  occupancyTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginBottom: spacing.sm,
  },
});

export default HomeView;
