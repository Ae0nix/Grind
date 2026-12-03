import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle } from 'react-native';
import { useApp } from '../../core/di/AppContext';
import { spacing } from '../theme/tokens';

interface SectionLabelProps {
  children: string;
  style?: StyleProp<TextStyle>;
}

/** Etichetta di sezione maiuscola, uguale in tutte le schermate. */
export function SectionLabel({ children, style }: SectionLabelProps) {
  const { colors } = useApp();
  return (
    <Text style={[styles.label, { color: colors.textMuted }, style]}>
      {children.toUpperCase()}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
});
