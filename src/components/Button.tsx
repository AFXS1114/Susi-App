// React Native Button component with typed props
import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, spacing, typography, MIN_TOUCH_TARGET } from '../theme/tokens';

export interface ButtonProps {
  /** Button variant */
  variant?: 'primary' | 'secondary' | 'ghost';
  /** Button text label */
  label: string;
  /** On press handler */
  onPress: () => void;
  /** Loading state */
  loading?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Test ID for accessibility */
  testID?: string;
  /** Optional custom style */
  style?: ViewStyle;
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  label,
  onPress,
  loading = false,
  disabled = false,
  testID,
  style,
}) => {
  const { t } = useTranslation();
  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';
  const isGhost = variant === 'ghost';

  const buttonStyle = [
    styles.button,
    isPrimary && styles.primary,
    isSecondary && styles.secondary,
    isGhost && styles.ghost,
    disabled && styles.disabled,
    style,
  ];

  const textStyle = [
    styles.text,
    isPrimary && styles.primaryText,
    isSecondary && styles.secondaryText,
    isGhost && styles.ghostText,
  ];

  const content = loading ? (
    <>
      <ActivityIndicator color={isPrimary ? colors.primary.text : colors.text} />
      <Text style={textStyle} allowFontScaling={true} accessibilityLiveRegion="polite">
        {t('common.loading')}
      </Text>
    </>
  ) : (
    <Text style={textStyle} allowFontScaling={true} accessibilityLiveRegion="polite">
      {label}
    </Text>
  );

  return (
    <TouchableOpacity
      style={buttonStyle}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {content}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  primary: {
    backgroundColor: colors.primary.bg,
    borderColor: colors.primary.bg,
  },
  secondary: {
    backgroundColor: colors.secondary.bg,
    borderColor: colors.secondary.bg,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  disabled: {
    opacity: 0.5,
    backgroundColor: colors.surface,
  },
  text: {
    fontFamily: typography.font.family,
    fontSize: typography.body.fontSize,
    fontWeight: typography.body.fontWeight,
    textAlign: 'center',
  },
  primaryText: {
    color: colors.primary.text,
  },
  secondaryText: {
    color: colors.secondary.text,
  },
  ghostText: {
    color: colors.text,
  },
});

export default Button;
