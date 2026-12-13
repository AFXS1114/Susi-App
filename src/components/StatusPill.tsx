// React Native StatusPill component with typed props
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { RoomStatus } from '../contracts/entities';

/** Payment-history rows can also show a neutral 'voided' state (spec 8.10). */
export type StatusPillStatus = RoomStatus | 'voided';

export interface StatusPillProps {
  /** The derived room status (or 'voided' for payment rows) */
  status: StatusPillStatus;
  /** Test ID */
  testID?: string;
}

const StatusPill: React.FC<StatusPillProps> = ({ status, testID }) => {
  const { t } = useTranslation();

  const getStatusConfig = () => {
    switch (status) {
      case 'paid':
        return {
          bg: colors.status.paid.bg,
          text: colors.status.paid.text,
          label: t('status.paid', 'Paid'),
        };
      case 'dueSoon':
        return {
          bg: colors.status.dueSoon.bg,
          text: colors.status.dueSoon.text,
          label: t('status.dueSoon', 'Due soon'),
        };
      case 'overdue':
        return {
          bg: colors.status.overdue.bg,
          text: colors.status.overdue.text,
          label: t('status.overdue', 'Overdue'),
        };
      case 'vacant':
        return {
          bg: colors.status.vacant.bg,
          text: colors.status.vacant.text,
          label: t('status.vacant', 'Vacant'),
        };
      case 'voided':
        return {
          bg: colors.status.vacant.bg,
          text: colors.status.vacant.text,
          label: t('status.voided', 'Voided'),
        };
      case 'upcoming':
      default:
        return {
          bg: colors.status.upcoming.bg,
          text: colors.status.upcoming.text,
          border: colors.status.upcoming.border,
          label: t('status.upcoming', 'Upcoming'),
        };
    }
  };

  const config = getStatusConfig();

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: config.bg },
        config.border ? { borderWidth: 1, borderColor: config.border } : null,
      ]}
      testID={testID}
      accessibilityRole="text"
      accessibilityLabel={config.label}
    >
      <Text style={[styles.text, { color: config.text }]} allowFontScaling={true}>
        {config.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.section.fontWeight,
  },
});

export default StatusPill;
