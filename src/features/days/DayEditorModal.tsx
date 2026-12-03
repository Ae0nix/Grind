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
import { Day } from '../../core/models/entities';
import { strings } from '../../shared/strings/it';
import { radius, spacing, typography } from '../../shared/theme/tokens';
import { WEEKDAYS_IT } from '../../shared/utils/date';
import { Divider } from '../../shared/components/Divider';
import { KeyboardAwareSheet } from '../../shared/components/KeyboardAwareSheet';

interface DayEditorModalProps {
  visible: boolean;
  day: Day | null;
  onClose: () => void;
  onSave: (input: {
    title: string;
    subtitle: string;
    weekday: number | null;
  }) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export function DayEditorModal({
  visible,
  day,
  onClose,
  onSave,
  onDelete,
}: DayEditorModalProps) {
  const { colors } = useApp();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [weekday, setWeekday] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle(day?.title ?? '');
      setSubtitle(day?.subtitle ?? '');
      setWeekday(day?.weekday ?? null);
    }
  }, [visible, day]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert(strings.common.error, 'Inserisci il titolo del giorno.');
      return;
    }
    setSaving(true);
    try {
      await onSave({ title: title.trim(), subtitle: subtitle.trim(), weekday });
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
      strings.days.deleteConfirmTitle,
      strings.days.deleteConfirmMessage,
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
              {day ? strings.days.editDayTitle : strings.days.newDayTitle}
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
              value={title}
              onChangeText={setTitle}
              placeholder={strings.days.titlePlaceholder}
              placeholderTextColor={colors.textMuted}
              autoFocus={!day}
              style={[
                typography.body,
                styles.input,
                { color: colors.textPrimary, borderColor: colors.border },
              ]}
            />
            <TextInput
              value={subtitle}
              onChangeText={setSubtitle}
              placeholder={strings.days.subtitlePlaceholder}
              placeholderTextColor={colors.textMuted}
              style={[
                typography.body,
                styles.input,
                { color: colors.textPrimary, borderColor: colors.border },
              ]}
            />

            <Text style={[typography.small, { color: colors.textMuted }]}>
              {strings.days.weekdayLabel} ({strings.common.optional})
            </Text>
            <View style={styles.weekdayRow}>
              <Pressable
                onPress={() => setWeekday(null)}
                style={[
                  styles.weekdayChip,
                  {
                    borderColor:
                      weekday === null ? colors.accent : colors.border,
                    backgroundColor:
                      weekday === null ? colors.highlightBg : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    typography.small,
                    {
                      color:
                        weekday === null ? colors.accent : colors.textSecondary,
                    },
                  ]}
                >
                  {strings.days.noWeekday}
                </Text>
              </Pressable>

              {WEEKDAYS_IT.map((w) => {
                const selected = weekday === w.value;
                return (
                  <Pressable
                    key={w.value}
                    onPress={() => setWeekday(w.value)}
                    style={[
                      styles.weekdayChip,
                      {
                        borderColor: selected ? colors.accent : colors.border,
                        backgroundColor: selected
                          ? colors.highlightBg
                          : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.small,
                        {
                          color: selected
                            ? colors.accent
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {w.short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {day && onDelete && (
              <View style={styles.footer}>
                <Pressable onPress={handleDelete} style={styles.deleteBtn}>
                  <Text style={[typography.body, { color: colors.danger }]}>
                    {strings.common.delete}
                  </Text>
                </Pressable>
              </View>
            )}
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
  weekdayRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  weekdayChip: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  deleteBtn: {
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
  },
  saveBtn: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.control,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
