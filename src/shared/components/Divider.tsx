import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../../core/di/AppContext';

export function Divider() {
  const { colors } = useApp();
  return <View style={[styles.line, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  line: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
});
