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
import Card from '../components/Card';
import TextField from '../components/TextField';
import { colors, spacing, typography, radius, MIN_TOUCH_TARGET } from '../theme/tokens';
import { MeterReadingViewProps, formatPeso } from '../contracts/entities';

export const MeterReadingView: React.FC<MeterReadingViewProps & { testID?: string }> = ({
  roomLabel,
  occupantName,
  meters,
  summary,
  onReadingChange,
  onToggleReset,
  onSave,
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
        <View style={styles.header}>
          <Text style={styles.headerTitle} allowFontScaling={true}>
            {t('tabs.bill', 'Bill')}
          </Text>
          <Text style={styles.headerSubtitle} allowFontScaling={true}>
            {roomLabel}
            {occupantName ? ` • ${occupantName}` : ''}
          </Text>
        </View>

        {meters.map((meter) => (
          <Card key={meter.type} style={styles.card} testID={`meter-card-${meter.type}`}>
            <View style={styles.meterHeader}>
              <Text style={styles.sectionTitle} allowFontScaling={true}>
                {meter.type === 'electricity'
                  ? t('bill.electricity', 'Electricity')
                  : t('bill.water', 'Water')}
              </Text>
              <Text style={styles.rateText} allowFontScaling={true}>
                {meter.rateLabel}
              </Text>
            </View>

            <Text style={styles.prevLabel} allowFontScaling={true}>
              {t('bill.previousReading', 'Previous')}: {meter.previousValue}
            </Text>

            <TextField
              label={t('bill.currentReading', 'New Reading')}
              placeholder={String(meter.previousValue)}
              value={meter.currentValueInput}
              onChange={(val) => onReadingChange(meter.type, val)}
              keyboardType="numeric"
              testID={`meter-input-${meter.type}`}
            />

            <TouchableOpacity
              style={styles.resetRow}
              onPress={() => onToggleReset(meter.type)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: meter.meterReset }}
              testID={`meter-reset-${meter.type}`}
            >
              <View style={[styles.checkbox, meter.meterReset && styles.checkboxChecked]}>
                {meter.meterReset ? <Text style={styles.checkboxMark}>✓</Text> : null}
              </View>
              <Text style={styles.resetLabel} allowFontScaling={true}>
                {t('bill.meterReset', 'Meter reset / replaced')}
              </Text>
            </TouchableOpacity>

            <View style={styles.computedRow}>
              <Text style={styles.computedLabel} allowFontScaling={true}>
                {t('bill.charge', 'Computed charge')}
              </Text>
              <Text style={styles.computedValue} allowFontScaling={true}>
                {meter.computedChargeLabel}
              </Text>
            </View>
          </Card>
        ))}

        <Card style={styles.card} testID="bill-summary-card">
          <Text style={styles.sectionTitle} allowFontScaling={true}>
            {t('bill.summary', 'Bill Summary')}
          </Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{t('roomDetail.rent', 'Rent')}</Text>
            <Text style={styles.summaryValue}>{formatPeso(summary.rentCentavos)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{t('bill.electricity', 'Electricity')}</Text>
            <Text style={styles.summaryValue}>{formatPeso(summary.electricityCentavos)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{t('bill.water', 'Water')}</Text>
            <Text style={styles.summaryValue}>{formatPeso(summary.waterCentavos)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>{t('bill.total', 'Total')}</Text>
            <Text style={styles.totalValue}>{formatPeso(summary.totalCentavos)}</Text>
          </View>

          <Button
            label={t('bill.saveAndGenerate', 'Save and generate bill')}
            onPress={onSave}
            variant="primary"
            style={styles.saveButton}
            testID="bill-save-button"
          />
        </Card>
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
    padding: spacing.screen,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  headerTitle: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
  },
  headerSubtitle: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  card: {
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  meterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
  },
  rateText: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  prevLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET,
    gap: spacing.sm,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: spacing.xxs,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.primary.bg,
    borderColor: colors.primary.bg,
  },
  checkboxMark: {
    color: colors.primary.text,
    fontSize: 14,
    fontWeight: '700',
  },
  resetLabel: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
    flex: 1,
  },
  computedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.background,
  },
  computedLabel: {
    fontFamily: typography.caption.fontFamily,
    fontSize: typography.caption.fontSize,
    color: colors.textMuted,
  },
  computedValue: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.primary.bg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  summaryLabel: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.textMuted,
  },
  summaryValue: {
    fontFamily: typography.body.fontFamily,
    fontSize: typography.body.fontSize,
    color: colors.text,
  },
  totalRow: {
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.background,
  },
  totalLabel: {
    fontFamily: typography.section.fontFamily,
    fontSize: typography.section.fontSize,
    fontWeight: typography.section.fontWeight,
    color: colors.text,
  },
  totalValue: {
    fontFamily: typography.title.fontFamily,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.text,
  },
  saveButton: {
    marginTop: spacing.md,
    borderRadius: radius.button,
  },
});

export default MeterReadingView;
