// React Native ProgressBar component with typed props
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography } from '../theme/tokens';

export interface ProgressBarProps {
  /** Current step (1-indexed) */
  current: number;
  /** Total steps */
  total: number;
  /** Optional custom step labels */
  stepLabels?: string[];
  /** Test ID */
  testID?: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ current, total, stepLabels, testID }) => {
  const progress = Math.min(Math.max(current / total, 0), 1);

  return (
    <View style={styles.container} testID={testID} accessibilityRole="progressbar">
      <View style={styles.track}>
        <View
          style={[styles.fill, { width: `${progress * 100}%` }]}
          accessibilityLabel={`Step ${current} of ${total}`}
        />
      </View>
      {stepLabels && stepLabels.length === total ? (
        <View style={styles.labels}>
          {stepLabels.map((label, index) => {
            const step = index + 1;
            const isCompleted = step < current;
            const isCurrent = step === current;
            return (
              <Text
                key={step}
                style={[
                  styles.labelText,
                  isCompleted && styles.labelCompleted,
                  isCurrent && styles.labelCurrent,
                ]}
                accessibilityLiveRegion="polite"
              >
                {label}
              </Text>
            );
          })}
        </View>
      ) : (
        <Text style={styles.stepLabel} accessibilityLiveRegion="polite">
          {`Step ${current} of ${total}`}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  track: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: spacing.xs,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  fill: {
    height: '100%',
    backgroundColor: colors.primary.bg,
    borderRadius: spacing.xs,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  labelText: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  labelCompleted: {
    color: colors.status.paid.text,
  },
  labelCurrent: {
    color: colors.text,
    fontWeight: typography.section.fontWeight,
  },
  stepLabel: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
});

export default ProgressBar;
