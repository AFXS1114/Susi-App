// React Native OccupancyBar component with typed props
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/tokens';

export interface OccupancyBarProps {
  /** Number of occupied units */
  filled: number;
  /** Total number of units */
  total: number;
  /** Test ID */
  testID?: string;
}

const OccupancyBar: React.FC<OccupancyBarProps> = ({ filled, total, testID }) => {
  const percentage = total > 0 ? (filled / total) * 100 : 0;
  const remaining = total - filled;

  return (
    <View style={styles.container} testID={testID} accessibilityRole="progressbar">
      <View style={styles.barContainer}>
        <View
          style={[styles.barFill, { width: `${percentage}%` }]}
          accessibilityLabel={`${filled} of ${total} occupied`}
        />
      </View>
      <View style={styles.labels}>
        <Text style={styles.labelText} allowFontScaling={true} accessibilityLiveRegion="polite">
          Occupied: {filled}
        </Text>
        {remaining > 0 && (
          <Text
            style={[styles.labelText, styles.remainingText]}
            allowFontScaling={true}
            accessibilityLiveRegion="polite"
          >
            Vacant: {remaining}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.sm,
  },
  barContainer: {
    height: 12,
    backgroundColor: colors.background,
    borderRadius: radius.pill,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.status.paid.bg,
    borderRadius: radius.pill,
    minWidth: 2,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  labelText: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  remainingText: {
    color: colors.status.overdue.text,
  },
});

export default OccupancyBar;
