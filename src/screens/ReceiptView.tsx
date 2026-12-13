import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import StatusPill from '../components/StatusPill';
import { colors, spacing, typography, radius } from '../theme/tokens';
import { ReceiptViewProps, formatPeso } from '../contracts/entities';

export const ReceiptView: React.FC<ReceiptViewProps & { testID?: string }> = ({
  tenantName,
  paidAt,
  lines,
  totalCentavos,
  onShareMessenger,
  onShareSms,
  onSaveImage,
  testID,
}) => {
  const { t } = useTranslation();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      testID={testID}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle} allowFontScaling={true}>
          {t('tabs.receipt', 'Receipt')}
        </Text>
      </View>

      <View style={styles.successBanner} accessibilityLiveRegion="polite">
        <Text style={styles.successBannerText} allowFontScaling={true}>
          {tenantName} — {t('receipt.recorded', 'Payment recorded')}
        </Text>
      </View>

      <Card style={styles.receiptCard} testID="receipt-card">
        <View style={styles.cardHeader}>
          <View style={styles.tenantBlock}>
            <Text style={styles.tenantName} allowFontScaling={true}>
              {tenantName}
            </Text>
            <Text style={styles.paidDate} allowFontScaling={true}>
              {paidAt.slice(0, 10)}
            </Text>
          </View>
          <StatusPill status="paid" testID="receipt-paid-pill" />
        </View>

        <View style={styles.linesContainer}>
          {lines.map((line, index) => (
            <View key={`${line.label}-${index}`} style={styles.lineRow}>
              <Text style={styles.lineLabel} allowFontScaling={true}>
                {line.label}
              </Text>
              <Text style={styles.lineAmount} allowFontScaling={true}>
                {formatPeso(line.amountCentavos)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel} allowFontScaling={true}>
            {t('bill.total', 'Total')}
          </Text>
          <Text style={styles.totalAmount} allowFontScaling={true}>
            {formatPeso(totalCentavos)}
          </Text>
        </View>
      </Card>

      <View style={styles.actions}>
        <Button
          label={t('receipt.shareMessenger', 'Share via Messenger')}
          onPress={onShareMessenger}
          variant="primary"
          testID="receipt-share-messenger-button"
        />
        <Button
          label={t('receipt.shareSms', 'Send via SMS')}
          onPress={onShareSms}
          variant="secondary"
          testID="receipt-share-sms-button"
        />
        <Button
          label={t('receipt.saveImage', 'Save as image')}
          onPress={onSaveImage}
          variant="ghost"
          testID="receipt-save-image-button"
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.screen,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.md,
  },
  headerTitle: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
  },
  successBanner: {
    backgroundColor: colors.status.paid.bg,
    borderRadius: radius.button,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  successBannerText: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.body.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.status.paid.text,
  },
  receiptCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.background,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  tenantBlock: {
    flex: 1,
  },
  tenantName: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
  },
  paidDate: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
    marginTop: spacing.xxs,
  },
  linesContainer: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  lineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lineLabel: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
  },
  lineAmount: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.background,
  },
  totalLabel: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
  },
  totalAmount: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
  },
  actions: {
    gap: spacing.sm,
  },
});

export default ReceiptView;
