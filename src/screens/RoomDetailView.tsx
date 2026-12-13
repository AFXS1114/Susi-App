import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import StatusPill from '../components/StatusPill';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { colors, spacing, typography } from '../theme/tokens';
import { RoomDetailViewProps, formatPeso } from '../contracts/entities';

export const RoomDetailView: React.FC<RoomDetailViewProps> = ({
  status,
  room,
  occupant,
  paymentHistory,
  onSendReminder,
  onMarkPaid,
  onMoveInPhotos,
  onMeterReadings,
  onBack,
  onRetry,
  testID,
}) => {
  const { t } = useTranslation();

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return <Skeleton variant="card" count={5} testID="room-detail-skeleton" />;
      case 'empty':
        return (
          <EmptyState
            message={t('roomDetail.emptyTitle', 'Room not found')}
            description={t('roomDetail.emptyMessage', 'This room may have been archived.')}
            actionLabel={t('common.back', 'Back')}
            onAction={onBack ?? (() => {})}
            testID="room-detail-empty-state"
          />
        );
      case 'error':
        return (
          <ErrorState
            title={t('roomDetail.errorTitle', "Can't load room details")}
            message={t('roomDetail.errorMessage', 'Saved on this phone, will sync later.')}
            actionLabel={t('common.retry', 'Try again')}
            onAction={onRetry ?? (() => {})}
            testID="room-detail-error-state"
          />
        );
      case 'ready':
        return (
          <ScrollView
            style={styles.readyScroll}
            contentContainerStyle={styles.readyScrollContent}
            showsVerticalScrollIndicator={false}
            testID="room-detail-ready-state"
          >
            {/* Room header with status */}
            <Card style={styles.roomHeaderCard} testID="room-detail-header-card">
              <View style={styles.roomHeaderRow}>
                <Text
                  style={styles.roomLabel}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {room.label}
                </Text>
                <StatusPill status={room.status} testID="room-detail-status-pill" />
              </View>
            </Card>

            {/* Tenant card */}
            {occupant ? (
              <Card style={styles.tenantCard} testID="room-detail-tenant-card">
                <Text
                  style={styles.sectionTitle}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {t('roomDetail.tenant', 'Tenant')}
                </Text>
                <View style={styles.tenantInfo}>
                  <View style={styles.tenantInfoRow}>
                    <Text
                      style={styles.tenantLabel}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.name', 'Name')}
                    </Text>
                    <Text
                      style={styles.tenantValue}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {occupant.fullName}
                    </Text>
                  </View>
                  <View style={styles.tenantInfoRow}>
                    <Text
                      style={styles.tenantLabel}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.mobile', 'Mobile')}
                    </Text>
                    <Text
                      style={styles.tenantValue}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {occupant.mobile}
                    </Text>
                  </View>
                  <View style={styles.tenantInfoRow}>
                    <Text
                      style={styles.tenantLabel}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.rent', 'Rent')}
                    </Text>
                    <Text
                      style={styles.tenantValue}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {formatPeso(occupant.rentCentavos)}/mo
                    </Text>
                  </View>
                  <View style={styles.tenantInfoRow}>
                    <Text
                      style={styles.tenantLabel}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.dueDay', 'Due Day')}
                    </Text>
                    <Text
                      style={styles.tenantValue}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {occupant.dueDay > 0
                        ? `${occupant.dueDay}${t('roomDetail.ordinalSuffix', '')}`
                        : '—'}
                    </Text>
                  </View>
                  <View style={styles.tenantInfoRow}>
                    <Text
                      style={styles.tenantLabel}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.leaseDates', 'Lease')}
                    </Text>
                    <Text
                      style={styles.tenantValue}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {occupant.leaseDates}
                    </Text>
                  </View>
                  <View style={styles.tenantInfoRow}>
                    <Text
                      style={styles.tenantLabel}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.depositHeld', 'Deposit Held')}
                    </Text>
                    <Text
                      style={styles.tenantValue}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {formatPeso(occupant.depositHeld)}
                    </Text>
                  </View>
                </View>
              </Card>
            ) : (
              <Card style={styles.tenantCard} testID="room-detail-vacant-card">
                <Text
                  style={styles.sectionTitle}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {t('roomDetail.vacant', 'Vacant')}
                </Text>
                <Text
                  style={styles.vacantText}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {t('roomDetail.noTenant', 'No tenant assigned to this room.')}
                </Text>
                <Button
                  label={t('roomDetail.addOccupant', 'Add Occupant')}
                  onPress={onMoveInPhotos}
                  variant="primary"
                  testID="room-detail-add-occupant-button"
                />
              </Card>
            )}

            {/* Shortcut buttons (only when occupied) */}
            {occupant ? (
              <View style={styles.shortcutsContainer} testID="room-detail-shortcuts">
                <Button
                  label={t('roomDetail.sendReminder', 'Send Reminder')}
                  onPress={onSendReminder}
                  variant="secondary"
                  style={styles.flexButton}
                  testID="room-detail-send-reminder-button"
                />
                <Button
                  label={t('roomDetail.markPaid', 'Mark Paid')}
                  onPress={onMarkPaid}
                  variant="primary"
                  style={styles.flexButton}
                  testID="room-detail-mark-paid-button"
                />
              </View>
            ) : null}

            {/* Payment history */}
            <Card style={styles.historyCard} testID="room-detail-history-card">
              <Text
                style={styles.sectionTitle}
                allowFontScaling={true}
                accessibilityLiveRegion="polite"
              >
                {t('roomDetail.paymentHistory', 'Payment History')}
              </Text>
              {paymentHistory.length === 0 ? (
                <Text
                  style={styles.emptyHistory}
                  allowFontScaling={true}
                  accessibilityLiveRegion="polite"
                >
                  {t('roomDetail.noHistory', 'No payment history yet.')}
                </Text>
              ) : (
                <View testID="room-detail-payment-history-list">
                  <View style={styles.historyHeader}>
                    <Text
                      style={styles.historyHeaderLabel}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.period', 'Period')}
                    </Text>
                    <Text
                      style={styles.historyHeaderAmount}
                      allowFontScaling={true}
                      accessibilityLiveRegion="polite"
                    >
                      {t('roomDetail.amount', 'Amount')}
                    </Text>
                  </View>
                  {paymentHistory.map((item) => (
                    <View style={styles.historyItem} key={item.period}>
                      <View style={styles.historyLeft}>
                        <Text
                          style={styles.historyPeriod}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {item.period}
                        </Text>
                        <Text
                          style={styles.historyDate}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {item.dateLabel}
                        </Text>
                      </View>
                      <View style={styles.historyRight}>
                        <Text
                          style={[
                            styles.historyAmount,
                            item.status === 'overdue' && styles.historyAmountOverdue,
                            item.status === 'voided' && styles.historyAmountVoided,
                          ]}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {formatPeso(item.amountCentavos)}
                        </Text>
                        <StatusPill
                          status={item.status === 'voided' ? 'overdue' : item.status}
                          testID={`room-detail-history-pill-${item.period}`}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </Card>

            {/* Action buttons at bottom */}
            <View style={styles.bottomActions} testID="room-detail-bottom-actions">
              <Button
                label={t('roomDetail.moveInPhotos', 'Move-in Photos')}
                onPress={onMoveInPhotos}
                variant="secondary"
                style={styles.flexButton}
                testID="room-detail-move-in-photos-button"
              />
              <Button
                label={t('roomDetail.meterReadings', 'Meter Readings')}
                onPress={onMeterReadings}
                variant="secondary"
                style={styles.flexButton}
                testID="room-detail-meter-readings-button"
              />
            </View>
          </ScrollView>
        );
    }
  };

  return (
    <View style={styles.container} testID={testID} accessibilityRole="main">
      <View style={styles.content}>{renderContent()}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  readyScroll: {
    flex: 1,
  },
  readyScrollContent: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  roomHeaderCard: {
    marginBottom: spacing.md,
  },
  roomHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  roomLabel: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
    flex: 1,
  },
  sectionTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    marginBottom: spacing.md,
  },
  tenantCard: {
    marginBottom: spacing.md,
  },
  vacantCard: {
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  tenantInfo: {
    gap: spacing.sm,
  },
  tenantInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tenantLabel: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    flex: 1,
  },
  tenantValue: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    fontWeight: typography.body.fontWeight,
    color: colors.text,
    textAlign: 'right',
  },
  vacantText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  shortcutsContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  historyCard: {
    marginBottom: spacing.md,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
    marginBottom: spacing.sm,
  },
  historyHeaderLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.textMuted,
  },
  historyHeaderAmount: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.textMuted,
    textAlign: 'right',
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
  },
  historyLeft: {
    flex: 1,
  },
  historyPeriod: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    fontWeight: typography.body.fontWeight,
    color: colors.text,
  },
  historyDate: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  historyRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  historyAmount: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
  },
  historyAmountOverdue: {
    color: colors.status.overdue.text,
  },
  historyAmountVoided: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  emptyHistory: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  bottomActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  flexButton: {
    flex: 1,
  },
});

export default RoomDetailView;
