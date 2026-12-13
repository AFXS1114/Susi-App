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

export interface PasswordResetViewProps {
  email: string;
  emailError?: string;
  successMessage?: string;
  loading: boolean;
  disabled: boolean;
  onEmailChange: (text: string) => void;
  onSubmit: () => void;
  onBackPress: () => void;
  testID?: string;
}

export const PasswordResetView: React.FC<PasswordResetViewProps> = ({
  email,
  emailError,
  successMessage,
  loading,
  disabled,
  onEmailChange,
  onSubmit,
  onBackPress,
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
              {t('reset.title', 'Reset Password')}
            </Text>
            <Text
              style={styles.instructions}
              allowFontScaling={true}
              accessibilityLiveRegion="polite"
            >
              {t(
                'reset.instructions',
                "Enter your email address and we'll send you instructions to reset your password."
              )}
            </Text>
          </View>

          <Card style={styles.formCard} testID="reset-form-card">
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
              testID="reset-email-input"
            />

            {successMessage ? (
              <View style={styles.successBanner} accessibilityLiveRegion="polite">
                <Text style={styles.successBannerText} allowFontScaling={true}>
                  {successMessage}
                </Text>
              </View>
            ) : null}

            <Button
              label={t('reset.submit', 'Send Reset Link')}
              onPress={onSubmit}
              loading={loading}
              disabled={disabled}
              variant="primary"
              style={styles.submitButton}
              testID="reset-submit-button"
            />

            <View style={styles.linkContainer}>
              <TouchableOpacity
                style={styles.linkButton}
                onPress={onBackPress}
                accessibilityRole="button"
                accessibilityLabel={t('reset.back', 'Back to Sign In')}
              >
                <Text style={styles.link} allowFontScaling={true}>
                  {t('reset.back', 'Back to Sign In')}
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
    paddingHorizontal: spacing.md,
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
    color: colors.text,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  instructions: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: typography.body.fontSize * 1.4,
  },
  formCard: {
    padding: spacing.lg,
  },
  successBanner: {
    backgroundColor: colors.status.paid.bg,
    borderRadius: spacing.sm,
    padding: spacing.sm,
    marginTop: spacing.xs,
  },
  successBannerText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.status.paid.text,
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

export default PasswordResetView;
