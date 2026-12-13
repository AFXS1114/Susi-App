// React Native FilterChip component with typed props
import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors, radius, spacing, typography, MIN_TOUCH_TARGET } from '../theme/tokens';

export interface FilterChipProps {
  /** Chip label */
  label: string;
  /** Is this chip selected/active */
  selected: boolean;
  /** On press handler */
  onPress: () => void;
  /** Test ID */
  testID?: string;
}

const FilterChip: React.FC<FilterChipProps> = ({ label, selected, onPress, testID }) => {
  const { t } = useTranslation();
  const isSelected = selected;

  const chipStyle = [styles.chip, isSelected ? styles.selected : styles.unselected];

  const textStyle = [styles.text, isSelected ? styles.selectedText : styles.unselectedText];

  return (
    <TouchableOpacity
      style={chipStyle}
      onPress={onPress}
      activeOpacity={0.8}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={t('common.filter', 'Filter') + ' ' + label}
    >
      <Text style={textStyle} allowFontScaling={true}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  selected: {
    backgroundColor: colors.primary.bg,
    borderColor: colors.primary.bg,
  },
  unselected: {
    backgroundColor: colors.surface,
    borderColor: colors.textMuted,
  },
  text: {
    fontFamily: typography.font.family,
    fontSize: typography.caption.fontSize,
    fontWeight: typography.section.fontWeight,
    textAlign: 'center',
  },
  selectedText: {
    color: colors.primary.text,
  },
  unselectedText: {
    color: colors.text,
  },
});

export default FilterChip;
