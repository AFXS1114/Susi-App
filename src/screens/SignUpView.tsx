import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import TextField from '../components/TextField';
import Card from '../components/Card';
import { colors, spacing, typography, MIN_TOUCH_TARGET } from '../theme/tokens';

export interface SignUpViewProps {
  email: string;
  password: string;
  confirmPassword: string;
  emailError?: string;
  passwordError?: string;
  confirmPasswordError?: string;
  loading: boolean;
  disabled: boolean;
  onEmailChange: (text: string) => void;
  onPasswordChange: (text: string) => void;
  onConfirmPasswordChange: (text: string) => void;
  onSubmit: () => void;
  onLoginPress: () => void;
  testID?: string;
}

export const SignUpView: React.FC<SignUpViewProps> = ({
  email,
  password,
  confirmPassword,
  emailError,
  passwordError,
  confirmPasswordError,
  loading,
  disabled,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
  onLoginPress,
  testID,
}) => {
  const { t } = useTranslation();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      testID={testID}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content} accessibilityRole="main">
          <View style={styles.header}>
            <Text style={styles.appName} allowFontScaling={true} accessibilityLiveRegion="polite">
              Susi
            </Text>
            <Text style={styles.title} allowFontScaling={true} accessibilityLiveRegion="polite">
              {t('signup.title', 'Create Account')}
            </Text>
          </View>

          <Card style={styles.formCard} testID="signup-form-card">
            <TextField
              label={t('login.email', 'Email')}
              placeholder={t('login.emailPlaceholder', 'Enter your email')}
              value={email}
              onChange={onEmailChange}
              error={emailError}
              disabled={disabled}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              testID="signup-email-input"
            />

            <TextField
              label={t('login.password', 'Password')}
              placeholder={t('login.passwordPlaceholder', 'Enter your password')}
              value={password}
              onChange={onPasswordChange}
              error={passwordError}
              secureTextEntry
              disabled={disabled}
              testID="signup-password-input"
            />

            <TextField
              label={t('signup.confirmPassword', 'Confirm Password')}
              placeholder={t('login.passwordPlaceholder', 'Enter your password')}
              value={confirmPassword}
              onChange={onConfirmPasswordChange}
              error={confirmPasswordError}
              secureTextEntry
              disabled={disabled}
              testID="signup-confirm-password-input"
            />

            <Button
              label={t('signup.submit', 'Create Account')}
              onPress={onSubmit}
              loading={loading}
              disabled={disabled}
              variant="primary"
              style={styles.submitButton}
              testID="signup-submit-button"
            />

            <View style={styles.linkContainer}>
              <TouchableOpacity
                style={styles.linkButton}
                onPress={onLoginPress}
                accessibilityRole="button"
                accessibilityLabel={t('signup.haveAccount', 'Already have an account? Sign In')}
              >
                <Text style={styles.link} allowFontScaling={true}>
                  {t('signup.haveAccount', 'Already have an account? Sign In')}
                </Text>
              </TouchableOpacity>
            </View>
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.screen,
  },
  content: {
    maxWidth: 500,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  appName: {
    fontFamily: typography.heroNumber.fontFamily,
    fontSize: typography.heroNumber.fontSize,
    fontWeight: typography.heroNumber.fontWeight,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  title: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.textMuted,
  },
  formCard: {
    padding: spacing.lg,
  },
  submitButton: {
    marginTop: spacing.md,
  },
  linkContainer: {
    marginTop: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  link: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.primary.bg,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
});

export default SignUpView;
