// React Native Skeleton component with typed props
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../theme/tokens';

export interface SkeletonProps {
  /** Skeleton variant (card, text, button) */
  variant?: 'card' | 'text' | 'button';
  /** Number of skeleton items to render */
  count?: number;
  /** Test ID */
  testID?: string;
}

const Skeleton: React.FC<SkeletonProps> = ({ variant = 'card', count = 1, testID }) => {
  const renderSkeleton = () => {
    switch (variant) {
      case 'card':
        return (
          <View style={styles.card} testID={testID && `${testID}-item`}>
            <View style={styles.shimmer} />
            <View style={styles.textLine} />
            <View style={[styles.textLine, { width: '60%' }]} />
          </View>
        );
      case 'text':
        return (
          <View style={styles.textContainer} testID={testID && `${testID}-item`}>
            <View style={styles.textLine} />
            <View style={[styles.textLine, { width: '80%' }]} />
          </View>
        );
      case 'button':
        return (
          <View style={styles.button} testID={testID && `${testID}-item`}>
            <View style={styles.shimmer} />
          </View>
        );
    }
  };

  return (
    <View style={styles.container} accessibilityRole="progressbar">
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.item} testID={`${testID}-${index}`.trim()}>
          {renderSkeleton()}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.screen,
  },
  item: {
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  shimmer: {
    height: 20,
    backgroundColor: colors.background,
    borderRadius: spacing.xs,
    marginBottom: spacing.sm,
    width: '100%',
  },
  textLine: {
    height: 14,
    backgroundColor: colors.background,
    borderRadius: spacing.xs,
    marginBottom: spacing.xs,
    width: '100%',
  },
  textContainer: {
    paddingVertical: spacing.xs,
  },
  button: {
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: spacing.sm,
    width: '100%',
  },
});

export default Skeleton;
