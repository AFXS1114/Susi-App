// LoginView presentational component (typed props)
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

export interface LoginViewProps {
  /** Current form values */
  email: string;
  password: string;
  /** Error messages */
  emailError?: string;
  passwordError?: string;
  /** Loading state */
  loading: boolean;
  /** Disabled state */
  disabled: boolean;
  /** Event handlers */
  onEmailChange: (text: string) => void;
  onPasswordChange: (text: string) => void;
  onLogin: () => void;
  onSignUp?: () => void;
  onForgotPassword?: () => void;
  /** Test ID */
  testID?: string;
}

const LoginView: React.FC<LoginViewProps> = ({
  email,
  password,
  emailError,
  passwordError,
  loading,
  disabled,
  onEmailChange,
  onPasswordChange,
  onLogin,
  onSignUp,
  onForgotPassword,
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
            <Text style={styles.tagline} allowFontScaling={true} accessibilityLiveRegion="polite">
              {t('common.tagline')}
            </Text>
          </View>

          <Card style={styles.formCard} testID="login-form-card">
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
              testID="login-email-input"
            />

            <TextField
              label={t('login.password', 'Password')}
              placeholder={t('login.passwordPlaceholder', 'Enter your password')}
              value={password}
              onChange={onPasswordChange}
              error={passwordError}
              secureTextEntry
              disabled={disabled}
              testID="login-password-input"
            />

            <Button
              label={t('login.signIn', 'Sign In')}
              onPress={onLogin}
              loading={loading}
              disabled={disabled}
              variant="primary"
              style={styles.loginButton}
              testID="login-submit-button"
            />

            <View style={styles.links}>
              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => onForgotPassword?.()}
                accessibilityRole="button"
                accessibilityLabel={t('login.forgotPassword', 'Forgot password?')}
              >
                <Text style={styles.link} allowFontScaling={true}>
                  {t('login.forgotPassword', 'Forgot password?')}
                </Text>
              </TouchableOpacity>

              {onSignUp && (
                <TouchableOpacity
                  style={styles.linkButton}
                  onPress={() => onSignUp?.()}
                  accessibilityRole="button"
                  accessibilityLabel={t('login.signUp', 'Create account')}
                >
                  <Text style={styles.link} allowFontScaling={true}>
                    {t('login.signUp', 'Create account')}
                  </Text>
                </TouchableOpacity>
              )}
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
    marginBottom: spacing.sm,
  },
  tagline: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: typography.body.fontSize * 1.4,
  },
  formCard: {
    padding: spacing.lg,
  },
  loginButton: {
    marginTop: spacing.md,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  linkButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  link: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.primary.bg,
    textDecorationLine: 'underline',
  },
});

export default LoginView;
