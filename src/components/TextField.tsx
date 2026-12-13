// React Native TextField component with typed props
import React from 'react';
import { View, TextInput, Text, StyleSheet, type TextInputProps } from 'react-native';
import { colors, spacing, typography, MIN_TOUCH_TARGET } from '../theme/tokens';

export interface TextFieldProps {
  /** Field label */
  label: string;
  /** Input placeholder */
  placeholder?: string;
  /** Current value */
  value: string;
  /** On change handler */
  onChange: (text: string) => void;
  /** Error message to display */
  error?: string;
  /** Secure text entry */
  secureTextEntry?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Keyboard type */
  keyboardType?: TextInputProps['keyboardType'];
  /** Auto-capitalize behavior */
  autoCapitalize?: TextInputProps['autoCapitalize'];
  /** Auto-correct behavior */
  autoCorrect?: boolean;
  /** Test ID */
  testID?: string;
}

const TextField: React.FC<TextFieldProps> = ({
  label,
  placeholder,
  value,
  onChange,
  error,
  secureTextEntry = false,
  disabled = false,
  keyboardType,
  autoCapitalize,
  autoCorrect,
  testID,
}) => {
  const hasError = !!error;

  return (
    <View style={styles.container}>
      <Text style={[styles.label, hasError && styles.errorLabel]} accessibilityLiveRegion="polite">
        {label}
      </Text>
      <TextInput
        style={[styles.input, hasError && styles.errorInput, disabled && styles.disabled]}
        placeholder={placeholder}
        value={value}
        onChangeText={onChange}
        secureTextEntry={secureTextEntry}
        editable={!disabled}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={label}
        testID={testID}
      />
      {error && (
        <Text style={styles.errorText} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },
  label: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.caption.fontWeight,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  errorLabel: {
    color: colors.status.overdue.text,
  },
  input: {
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: colors.surface,
    borderColor: colors.textMuted,
    borderWidth: 1,
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontFamily: typography.font.family,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
  errorInput: {
    borderColor: colors.status.overdue.text,
    backgroundColor: colors.status.overdue.bg,
  },
  disabled: {
    backgroundColor: colors.background,
    opacity: 0.5,
  },
  errorText: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    color: colors.status.overdue.text,
    marginTop: spacing.xs,
  },
});

export default TextField;
