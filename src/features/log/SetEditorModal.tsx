import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useApp } from '../../core/di/AppContext';
import { SetRecord } from '../../core/models/entities';
import { strings } from '../../shared/strings/it';
import { spacing, typography } from '../../shared/theme/tokens';
import { formatShortDateIt } from '../../shared/utils/date';
import { Divider } from '../../shared/components/Divider';
import { KeyboardAwareSheet } from '../../shared/components/KeyboardAwareSheet';

interface EditableSetRow {
  weightText: string;
  repsText: string;
}

interface SetEditorModalProps {
  visible: boolean;
  exerciseName: string;
  date: string;
  initialSets: SetRecord[];
  lastEntrySets: SetRecord[] | null;
  isExistingEntry: boolean;
  onClose: () => void;
  onSave: (sets: SetRecord[]) => Promise<void>;
  onDelete?: () => Promise<void>;
}

function toEditable(sets: SetRecord[]): EditableSetRow[] {
  if (sets.length === 0) {
    return [{ weightText: '', repsText: '' }];
  }
  return sets.map((s) => ({
    weightText: String(s.weightKg).replace('.', ','),
    repsText: String(s.reps),
  }));
}

function parseWeight(text: string): number {
  const normalized = text.replace(',', '.').trim();
  const val = parseFloat(normalized);
  if (Number.isNaN(val) || val < 0) return 0;
  return Math.round(val * 2) / 2;
}

function parseReps(text: string): number {
  const val = parseInt(text.trim(), 10);
  if (Number.isNaN(val) || val <= 0) return 0;
  return val;
}

export function SetEditorModal({
  visible,
  exerciseName,
  date,
  initialSets,
  lastEntrySets,
  isExistingEntry,
  onClose,
  onSave,
  onDelete,
}: SetEditorModalProps) {
  const { colors } = useApp();
  const [rows, setRows] = useState<EditableSetRow[]>(() =>
    toEditable(initialSets)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setRows(toEditable(initialSets));
    }
  }, [visible, initialSets]);

  const handleCopyLastTime = () => {
    if (!lastEntrySets || lastEntrySets.length === 0) return;
    setRows(toEditable(lastEntrySets));
  };

  const handleAddSet = () => {
    const last = rows[rows.length - 1];
    setRows((prev) => [
      ...prev,
      {
        weightText: last ? last.weightText : '',
        repsText: last ? last.repsText : '',
      },
    ]);
  };

  const handleRemoveSet = (index: number) => {
    setRows((prev) => {
      if (prev.length <= 1) {
        return [{ weightText: '', repsText: '' }];
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleStepWeight = (index: number, delta: number) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const current = parseWeight(row.weightText);
        const next = Math.max(0, Math.round((current + delta) * 2) / 2);
        return {
          ...row,
          weightText: String(next).replace('.', ','),
        };
      })
    );
  };

  const handleSave = async () => {
    const parsed: SetRecord[] = rows
      .map((r) => ({
        weightKg: parseWeight(r.weightText),
        reps: parseReps(r.repsText),
      }))
      .filter((s) => s.reps > 0);

    if (parsed.length === 0) {
      Alert.alert(strings.common.error, strings.log.validationError);
      return;
    }

    setSaving(true);
    try {
      await onSave(parsed);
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

  const handleDelete = () => {
    if (!onDelete) return;
    Alert.alert(
      strings.log.deleteEntryConfirmTitle,
      strings.log.deleteEntryConfirmMessage,
      [
        { text: strings.common.cancel, style: 'cancel' },
        {
          text: strings.common.delete,
          style: 'destructive',
          onPress: async () => {
            await onDelete();
            onClose();
          },
        },
      ]
    );
  };

  const dateLabel = formatShortDateIt(date);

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
              {strings.log.editorTitle(exerciseName, dateLabel)}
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

          {lastEntrySets && lastEntrySets.length > 0 && (
            <View style={styles.copyRow}>
              <Pressable
                onPress={handleCopyLastTime}
                style={[
                  styles.copyBtn,
                  { borderColor: colors.border },
                ]}
              >
                <Text style={[typography.small, { color: colors.accent }]}>
                  {strings.log.copyLastTime}
                </Text>
              </Pressable>
            </View>
          )}

          <ScrollView
            style={styles.rowsContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.columnLabels}>
              <Text
                style={[
                  typography.small,
                  styles.colWeightLabel,
                  { color: colors.textMuted },
                ]}
              >
                {strings.log.weightLabel}
              </Text>
              <Text
                style={[
                  typography.small,
                  styles.colRepsLabel,
                  { color: colors.textMuted },
                ]}
              >
                {strings.log.repsLabel}
              </Text>
            </View>

            {rows.map((row, index) => (
              <View key={index} style={styles.setRow}>
                <Text
                  style={[
                    typography.small,
                    styles.setIndex,
                    { color: colors.textMuted },
                  ]}
                >
                  {index + 1}.
                </Text>

                <Pressable
                  onPress={() => handleStepWeight(index, -0.5)}
                  style={[styles.stepBtn, { borderColor: colors.border }]}
                >
                  <Text style={[typography.body, { color: colors.textPrimary }]}>
                    −
                  </Text>
                </Pressable>

                <TextInput
                  value={row.weightText}
                  onChangeText={(text) =>
                    setRows((prev) =>
                      prev.map((r, i) =>
                        i === index ? { ...r, weightText: text } : r
                      )
                    )
                  }
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    typography.bodyStrong,
                    styles.input,
                    styles.weightInput,
                    {
                      color: colors.textPrimary,
                      borderColor: colors.border,
                    },
                  ]}
                />

                <Pressable
                  onPress={() => handleStepWeight(index, 0.5)}
                  style={[styles.stepBtn, { borderColor: colors.border }]}
                >
                  <Text style={[typography.body, { color: colors.textPrimary }]}>
                    +
                  </Text>
                </Pressable>

                <Text
                  style={[
                    typography.body,
                    styles.times,
                    { color: colors.textMuted },
                  ]}
                >
                  ×
                </Text>

                <TextInput
                  value={row.repsText}
                  onChangeText={(text) =>
                    setRows((prev) =>
                      prev.map((r, i) =>
                        i === index ? { ...r, repsText: text } : r
                      )
                    )
                  }
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    typography.bodyStrong,
                    styles.input,
                    styles.repsInput,
                    {
                      color: colors.textPrimary,
                      borderColor: colors.border,
                    },
                  ]}
                />

                <Pressable
                  onPress={() => handleRemoveSet(index)}
                  style={styles.removeBtn}
                  accessibilityLabel={strings.log.removeSet}
                >
                  <Text style={[typography.body, { color: colors.textMuted }]}>
                    ✕
                  </Text>
                </Pressable>
              </View>
            ))}

            <Pressable onPress={handleAddSet} style={styles.addSetBtn}>
              <Text style={[typography.bodyStrong, { color: colors.accent }]}>
                {strings.log.addSet}
              </Text>
            </Pressable>
          </ScrollView>

          <Divider />

          <View style={styles.footer}>
            {isExistingEntry && onDelete ? (
              <Pressable onPress={handleDelete} style={styles.deleteBtn}>
                <Text style={[typography.body, { color: colors.danger }]}>
                  {strings.common.delete}
                </Text>
              </Pressable>
            ) : (
              <View />
            )}

            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={[
                styles.saveBtn,
                { backgroundColor: colors.accent, opacity: saving ? 0.6 : 1 },
              ]}
            >
              <Text style={[typography.bodyStrong, { color: colors.accentText }]}>
                {strings.common.save}
              </Text>
            </Pressable>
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
  copyRow: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    alignItems: 'flex-start',
  },
  copyBtn: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 4,
    justifyContent: 'center',
  },
  rowsContainer: {
    flexGrow: 0,
    flexShrink: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  columnLabels: {
    flexDirection: 'row',
    paddingLeft: 28,
    marginBottom: spacing.xs,
  },
  colWeightLabel: {
    width: 150,
  },
  colRepsLabel: {
    width: 64,
    marginLeft: 20,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  setIndex: {
    width: 24,
  },
  stepBtn: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: spacing.minTouchTarget,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 4,
    textAlign: 'center',
    paddingHorizontal: spacing.xs,
  },
  weightInput: {
    width: 64,
    marginHorizontal: spacing.xs,
  },
  times: {
    marginHorizontal: spacing.sm,
  },
  repsInput: {
    width: 58,
  },
  removeBtn: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
  addSetBtn: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  deleteBtn: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    paddingRight: spacing.md,
  },
  saveBtn: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
