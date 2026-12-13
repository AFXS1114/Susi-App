// React Native ErrorState component with typed props
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Button from './Button';
import { colors, spacing, typography } from '../theme/tokens';

export interface ErrorStateProps {
  /** Title */
  title: string;
  /** Message */
  message: string;
  /** Action label */
  actionLabel: string;
  /** Action handler */
  onAction: () => void;
  /** Test ID */
  testID?: string;
}

const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  actionLabel,
  onAction,
  testID,
}) => {
  return (
    <View style={styles.container} testID={testID} accessibilityRole="alert">
      <Text style={styles.title} allowFontScaling={true} accessibilityLiveRegion="polite">
        {title}
      </Text>
      <Text style={styles.message} allowFontScaling={true} accessibilityLiveRegion="polite">
        {message}
      </Text>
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
    backgroundColor: colors.background,
  },
  title: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.status.overdue.text,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  message: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  button: {
    marginTop: spacing.md,
  },
});

export default ErrorState;
