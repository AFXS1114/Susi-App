import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import { colors, spacing, typography } from '../theme/tokens';

export interface EmailVerifyViewProps {
  loading: boolean;
  disabled: boolean;
  statusMessage?: string;
  errorMessage?: string;
  onResend: () => void;
  onCheckVerified?: () => void;
  onLogout: () => void;
  testID?: string;
}

export const EmailVerifyView: React.FC<EmailVerifyViewProps> = ({
  loading,
  disabled,
  statusMessage,
  errorMessage,
  onResend,
  onCheckVerified,
  onLogout,
  testID,
}) => {
  const { t } = useTranslation();

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      testID={testID}
    >
      <View style={styles.content} accessibilityRole="main">
        <View style={styles.header}>
          <Text style={styles.appName} allowFontScaling={true} accessibilityLiveRegion="polite">
            Susi
          </Text>
          <Text style={styles.title} allowFontScaling={true} accessibilityLiveRegion="polite">
            {t('verify.title', 'Verify your email')}
          </Text>
          <Text
            style={styles.instructions}
            allowFontScaling={true}
            accessibilityLiveRegion="polite"
          >
            {t('verify.instructions', 'Check your inbox for a verification link.')}
          </Text>
        </View>

        <Card style={styles.actionsCard} testID="verify-actions-card">
          {statusMessage ? (
            <View style={styles.statusBanner} accessibilityLiveRegion="polite">
              <Text style={styles.statusBannerText} allowFontScaling={true}>
                {statusMessage}
              </Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorBanner} accessibilityLiveRegion="polite">
              <Text style={styles.errorBannerText} allowFontScaling={true}>
                {errorMessage}
              </Text>
            </View>
          ) : null}

          {onCheckVerified ? (
            <Button
              label={t('verify.checkVerified', "I've verified my email")}
              onPress={onCheckVerified}
              loading={loading}
              disabled={disabled}
              variant="primary"
              testID="verify-check-button"
            />
          ) : null}

          <Button
            label={t('verify.resend', 'Resend verification email')}
            onPress={onResend}
            loading={!onCheckVerified && loading}
            disabled={disabled}
            variant={onCheckVerified ? 'secondary' : 'primary'}
            testID="verify-resend-button"
          />

          <Button
            label={t('verify.logout', 'Log out')}
            onPress={onLogout}
            disabled={disabled}
            variant="ghost"
            testID="verify-logout-button"
          />
        </Card>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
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
  actionsCard: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  statusBanner: {
    backgroundColor: colors.status.paid.bg,
    borderRadius: spacing.sm,
    padding: spacing.sm,
  },
  statusBannerText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.status.paid.text,
  },
  errorBanner: {
    backgroundColor: colors.status.overdue.bg,
    borderRadius: spacing.sm,
    padding: spacing.sm,
  },
  errorBannerText: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.status.overdue.text,
  },
});

export default EmailVerifyView;
