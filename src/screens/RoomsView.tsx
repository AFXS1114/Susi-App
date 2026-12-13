import React from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import FilterChip from '../components/FilterChip';
import StatusPill from '../components/StatusPill';
import Skeleton from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { colors, spacing, typography, MIN_TOUCH_TARGET, radius } from '../theme/tokens';
import { RoomsViewProps } from '../contracts/entities';

const FILTER_OPTIONS: { value: RoomsViewProps['filter']; labelKey: string }[] = [
  { value: 'all', labelKey: 'rooms.all' },
  { value: 'overdue', labelKey: 'rooms.overdue' },
  { value: 'dueSoon', labelKey: 'rooms.dueSoon' },
  { value: 'vacant', labelKey: 'rooms.vacant' },
];

type RoomGridItem = RoomsViewProps['rooms'][number] & { isSpacer?: boolean };

export const RoomsView: React.FC<RoomsViewProps> = ({
  status,
  filter,
  rooms,
  onFilterChange,
  onRoomPress,
  onAddRoom,
  onRetry,
  testID,
}) => {
  const { t } = useTranslation();

  const gridData: RoomGridItem[] =
    rooms.length % 2 === 1
      ? [...rooms, { id: '__spacer__', label: '', status: 'vacant', isSpacer: true }]
      : rooms;

  const renderContent = () => {
    switch (status) {
      case 'loading':
        return <Skeleton variant="card" count={6} testID="rooms-skeleton" />;
      case 'empty':
        return (
          <EmptyState
            message={t('rooms.emptyTitle', 'No rooms yet')}
            description={t(
              'rooms.emptyMessage',
              'Add your first room to start tracking rent and utilities.'
            )}
            actionLabel={t('rooms.addRoom', 'Add Room')}
            onAction={onAddRoom}
            testID="rooms-empty-state"
          />
        );
      case 'error':
        return (
          <ErrorState
            title={t('rooms.errorTitle', "Can't load rooms")}
            message={t('rooms.errorMessage', 'Saved on this phone, will sync later.')}
            actionLabel={t('common.retry', 'Try again')}
            onAction={onRetry ?? (() => {})}
            testID="rooms-error-state"
          />
        );
      case 'ready':
        return (
          <View testID="rooms-ready-state" style={styles.readyContainer}>
            {/* Filter chips */}
            <View style={styles.filterContainer} testID="rooms-filter-chips">
              {FILTER_OPTIONS.map((option) => (
                <FilterChip
                  key={option.value}
                  label={t(option.labelKey)}
                  selected={filter === option.value}
                  onPress={() => onFilterChange(option.value)}
                  testID={`rooms-filter-${option.value}`}
                />
              ))}
            </View>

            {/* Two-column grid */}
            {rooms.length === 0 && filter !== 'all' ? (
              <View style={styles.filterEmptyWrapper}>
                <EmptyState
                  message={t('rooms.filterEmptyTitle', 'No rooms match this filter')}
                  description={t(
                    'rooms.filterEmptyMessage',
                    'Try a different filter or add a new room.'
                  )}
                  actionLabel={t('rooms.addRoom', 'Add Room')}
                  onAction={onAddRoom}
                  testID="rooms-filter-empty-state"
                />
              </View>
            ) : (
              <FlatList
                data={gridData}
                renderItem={({ item }) => {
                  if (item.isSpacer) {
                    return <View style={styles.roomCardSpacer} />;
                  }
                  const isVacant = item.status === 'vacant' && !item.occupantName;
                  return (
                    <TouchableOpacity
                      style={styles.roomCard}
                      onPress={() => onRoomPress(item.id)}
                      activeOpacity={0.8}
                      testID={`rooms-room-card-${item.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.label}, ${t(`status.${item.status}`, item.status)}`}
                      accessibilityHint={t('rooms.pressToView', 'Press to view details')}
                    >
                      <View style={styles.roomCardHeader}>
                        <Text
                          style={styles.roomLabel}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {item.label}
                        </Text>
                        <StatusPill status={item.status} testID={`rooms-status-pill-${item.id}`} />
                      </View>
                      {item.occupantName ? (
                        <Text
                          style={styles.occupantName}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {item.occupantName}
                        </Text>
                      ) : isVacant ? (
                        <Text
                          style={styles.occupantName}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {t('rooms.noTenant', 'No tenant')}
                        </Text>
                      ) : null}
                      {item.dueDate ? (
                        <Text
                          style={styles.dueDate}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {t('rooms.due', 'Due')} {item.dueDate}
                        </Text>
                      ) : isVacant ? (
                        <Text
                          style={styles.dueDate}
                          allowFontScaling={true}
                          accessibilityLiveRegion="polite"
                        >
                          {t('rooms.readyToRent', 'Ready to rent')}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                }}
                keyExtractor={(item) => item.id}
                numColumns={2}
                columnWrapperStyle={styles.gridRow}
                contentContainerStyle={styles.gridContainer}
                showsVerticalScrollIndicator={false}
                testID="rooms-grid"
                ListEmptyComponent={<View style={styles.emptyGridContainer} />}
              />
            )}

            {/* Add room button pinned at bottom */}
            <TouchableOpacity
              style={styles.addRoomButton}
              onPress={onAddRoom}
              activeOpacity={0.8}
              testID="rooms-add-room-button"
              accessibilityRole="button"
              accessibilityLabel={t('rooms.addRoom', 'Add Room')}
            >
              <Text
                style={styles.addRoomButtonText}
                allowFontScaling={true}
                accessibilityLiveRegion="polite"
              >
                + {t('rooms.addRoom', 'Add Room')}
              </Text>
            </TouchableOpacity>
          </View>
        );
    }
  };

  return (
    <View style={styles.container} testID={testID} accessibilityRole="main">
      <View style={styles.header}>
        <Text style={styles.headerTitle} allowFontScaling={true} accessibilityLiveRegion="polite">
          {t('rooms.title', 'Rooms')}
        </Text>
      </View>

      <View style={styles.content}>{renderContent()}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.md,
  },
  readyContainer: {
    flex: 1,
  },
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  filterEmptyWrapper: {
    flex: 1,
  },
  addRoomButton: {
    backgroundColor: colors.primary.bg,
    borderRadius: radius.button,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    marginTop: spacing.sm,
  },
  addRoomButtonText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.primary.text,
  },
  gridContainer: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  gridRow: {
    gap: spacing.md,
  },
  roomCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  roomCardSpacer: {
    flex: 1,
    minWidth: 0,
  },
  roomCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  roomLabel: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    flex: 1,
  },
  occupantName: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  dueDate: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  emptyGridContainer: {
    flex: 1,
    minHeight: 200,
  },
});

export default RoomsView;
