import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useApp } from '../../core/di/AppContext';
import { strings } from '../../shared/strings/it';
import { radius, spacing, typography } from '../../shared/theme/tokens';
import { Divider } from '../../shared/components/Divider';
import { KeyboardAwareSheet } from '../../shared/components/KeyboardAwareSheet';

interface AddVariantModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (name: string, notes: string) => Promise<void>;
}

export function AddVariantModal({
  visible,
  onClose,
  onSave,
}: AddVariantModalProps) {
  const { colors } = useApp();
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setName('');
      setNotes('');
    }
  }, [visible]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(strings.common.error, 'Inserisci il nome della variante.');
      return;
    }
    setSaving(true);
    try {
      await onSave(name.trim(), notes.trim());
      onClose();
    } catch (err) {
      Alert.alert(
        strings.common.error,
        err instanceof Error ? err.message : 'Errore nel salvataggio'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAwareSheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
            <Pressable
              onPress={onClose}
              style={styles.headerActionLeft}
              hitSlop={8}
            >
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {strings.common.cancel}
              </Text>
            </Pressable>
            <Text
              style={[
                typography.bodyStrong,
                { color: colors.textPrimary, flex: 1, textAlign: 'center' },
              ]}
              numberOfLines={1}
            >
              {strings.exercises.addVariantPageTitle}
            </Text>
            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={[styles.headerAction, { opacity: saving ? 0.6 : 1 }]}
              hitSlop={8}
            >
              <Text style={[typography.bodyStrong, { color: colors.accent }]}>
                {strings.common.save}
              </Text>
            </Pressable>
          </View>
          <Divider />
          <View style={styles.body}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={strings.exercises.variantNamePlaceholder}
              placeholderTextColor={colors.textMuted}
              autoFocus
              style={[
                typography.body,
                styles.input,
                { color: colors.textPrimary, borderColor: colors.border },
              ]}
            />
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder={strings.exercises.variantNotesPlaceholder}
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                typography.body,
                styles.input,
                styles.notesInput,
                { color: colors.textPrimary, borderColor: colors.border },
              ]}
            />
          </View>
    </KeyboardAwareSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    minHeight: 52,
  },
  headerActionLeft: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    paddingRight: spacing.md,
  },
  headerAction: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    paddingLeft: spacing.md,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  input: {
    minHeight: spacing.minTouchTarget,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  notesInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  saveBtn: {
    minHeight: spacing.minTouchTarget,
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
