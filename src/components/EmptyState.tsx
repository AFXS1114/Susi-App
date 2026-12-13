// React Native EmptyState component with typed props
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Button from './Button';
import { colors, spacing, typography } from '../theme/tokens';

export interface EmptyStateProps {
  /** Main message to display */
  message: string;
  /** Optional description */
  description?: string;
  /** Action button label */
  actionLabel: string;
  /** Action handler */
  onAction: () => void;
  /** Test ID */
  testID?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  message,
  description,
  actionLabel,
  onAction,
  testID,
}) => {
  return (
    <View style={styles.container} testID={testID} accessibilityRole="alert">
      <Text style={styles.message} allowFontScaling={true} accessibilityLiveRegion="polite">
        {message}
      </Text>
      {description && (
        <Text style={styles.description} allowFontScaling={true} accessibilityLiveRegion="polite">
          {description}
        </Text>
      )}
      <Button
        label={actionLabel}
        onPress={onAction}
        variant="primary"
        style={styles.button}
        testID={`${testID}-action`}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.screen,
  },
  message: {
    fontFamily: typography.font.family,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    fontFamily: typography.font.family,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  button: {
    marginTop: spacing.md,
  },
});

export default EmptyState;
