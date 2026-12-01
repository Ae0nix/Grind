import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../core/di/AppContext';
import { importSeedProgram } from '../../core/db/seed';
import { Day } from '../../core/models/entities';
import { RootStackParamList } from '../../navigation/types';
import { Divider } from '../../shared/components/Divider';
import { strings } from '../../shared/strings/it';
import { spacing, typography } from '../../shared/theme/tokens';
import { getLocalWeekday } from '../../shared/utils/date';
import { DayEditorModal } from './DayEditorModal';

type Props = NativeStackScreenProps<RootStackParamList, 'DaysHome'>;

export function DaysHomeScreen({ navigation }: Props) {
  const { container, colors } = useApp();
  const insets = useSafeAreaInsets();
  const [days, setDays] = useState<Day[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [reorderMode, setReorderMode] = useState(false);
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingDay, setEditingDay] = useState<Day | null>(null);

  const todayWeekday = getLocalWeekday();

  const loadDays = useCallback(async () => {
    try {
      const list = await container.dayService.listDays();
      setDays(list);
    } finally {
      setLoading(false);
    }
  }, [container]);

  useFocusEffect(
    useCallback(() => {
      loadDays();
    }, [loadDays])
  );

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: strings.days.screenTitle,
      headerRight: () => (
        <View style={styles.headerActions}>
          {days.length > 1 && (
            <Pressable
              onPress={() => setReorderMode((v) => !v)}
              style={styles.headerBtn}
              hitSlop={8}
            >
              <Text style={[typography.body, { color: colors.accent }]}>
                {reorderMode
                  ? strings.days.reorderDone
                  : strings.days.reorderMode}
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            style={styles.headerBtn}
            hitSlop={8}
          >
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              ☰
            </Text>
          </Pressable>
        </View>
      ),
    });
  }, [navigation, colors, days.length, reorderMode]);

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= days.length) return;
    const next = [...days];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setDays(next);
    await container.dayService.reorderDays(next.map((d) => d.id));
  };

  const handleImportSeed = async () => {
    setSeeding(true);
    try {
      await importSeedProgram({
        dayService: container.dayService,
        exerciseService: container.exerciseService,
        logService: container.logService,
        metaRepo: container.metaRepo,
      });
      await loadDays();
    } catch (err) {
      Alert.alert(
        strings.common.error,
        err instanceof Error ? err.message : 'Errore importazione scheda'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveDay = async (input: {
    title: string;
    subtitle: string;
    weekday: number | null;
  }) => {
    if (editingDay) {
      await container.dayService.updateDay(editingDay.id, input);
    } else {
      await container.dayService.createDay(input);
    }
    await loadDays();
  };

  const handleDeleteDay = async () => {
    if (!editingDay) return;
    await container.dayService.deleteDay(editingDay.id);
    await loadDays();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {days.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text
            style={[
              typography.title,
              { color: colors.textPrimary, textAlign: 'center' },
            ]}
          >
            {strings.days.emptyTitle}
          </Text>
          <Text
            style={[
              typography.body,
              {
                color: colors.textSecondary,
                textAlign: 'center',
                marginTop: spacing.xs,
              },
            ]}
          >
            {strings.days.emptyHint}
          </Text>

          <Pressable
            onPress={handleImportSeed}
            disabled={seeding}
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.accent, opacity: seeding ? 0.6 : 1 },
            ]}
          >
            <Text style={[typography.bodyStrong, { color: colors.accentText }]}>
              {strings.days.importSeedButton}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setEditingDay(null);
              setEditorVisible(true);
            }}
            style={[styles.secondaryBtn, { borderColor: colors.border }]}
          >
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {strings.days.addDay}
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={days}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={Divider}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
          renderItem={({ item, index }) => {
            const isToday = item.weekday === todayWeekday;
            return (
              <Pressable
                onPress={() => {
                  if (!reorderMode) {
                    navigation.navigate('DayDetail', {
                      dayId: item.id,
                      dayTitle: item.title,
                    });
                  }
                }}
                onLongPress={() => {
                  setEditingDay(item);
                  setEditorVisible(true);
                }}
                style={[
                  styles.dayRow,
                  isToday && { backgroundColor: colors.highlightBg },
                ]}
              >
                <View style={styles.dayInfo}>
                  <View style={styles.dayTitleLine}>
                    <Text
                      style={[
                        typography.title,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {item.title}
                    </Text>
                    {isToday && (
                      <Text
                        style={[
                          typography.small,
                          styles.todayTag,
                          { color: colors.accent },
                        ]}
                      >
                        · {strings.days.todayBadge}
                      </Text>
                    )}
                  </View>
                  {item.subtitle.length > 0 && (
                    <Text
                      style={[
                        typography.small,
                        { color: colors.textSecondary, marginTop: 2 },
                      ]}
                    >
                      {item.subtitle}
                    </Text>
                  )}
                </View>

                {reorderMode ? (
                  <View style={styles.reorderButtons}>
                    <Pressable
                      onPress={() => handleMove(index, -1)}
                      disabled={index === 0}
                      style={[
                        styles.reorderBtn,
                        { opacity: index === 0 ? 0.3 : 1 },
                      ]}
                    >
                      <Text
                        style={[typography.bodyStrong, { color: colors.accent }]}
                      >
                        ↑
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleMove(index, 1)}
                      disabled={index === days.length - 1}
                      style={[
                        styles.reorderBtn,
                        { opacity: index === days.length - 1 ? 0.3 : 1 },
                      ]}
                    >
                      <Text
                        style={[typography.bodyStrong, { color: colors.accent }]}
                      >
                        ↓
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => {
                      setEditingDay(item);
                      setEditorVisible(true);
                    }}
                    style={styles.editDayBtn}
                    hitSlop={8}
                  >
                    <Text style={[typography.small, { color: colors.textMuted }]}>
                      {strings.common.edit}
                    </Text>
                  </Pressable>
                )}
              </Pressable>
            );
          }}
          ListFooterComponent={
            <View>
              <Divider />
              <Pressable
                onPress={() => {
                  setEditingDay(null);
                  setEditorVisible(true);
                }}
                style={styles.addRow}
              >
                <Text style={[typography.bodyStrong, { color: colors.accent }]}>
                  {strings.days.addDay}
                </Text>
              </Pressable>
            </View>
          }
        />
      )}

      <DayEditorModal
        visible={editorVisible}
        day={editingDay}
        onClose={() => setEditorVisible(false)}
        onSave={handleSaveDay}
        onDelete={editingDay ? handleDeleteDay : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerBtn: {
    minWidth: spacing.minTouchTarget,
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  primaryBtn: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  secondaryBtn: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 68,
  },
  dayInfo: {
    flex: 1,
  },
  dayTitleLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  todayTag: {
    marginLeft: spacing.sm,
    fontWeight: '600',
  },
  editDayBtn: {
    minWidth: spacing.minTouchTarget,
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  reorderButtons: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  reorderBtn: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addRow: {
    minHeight: spacing.minTouchTarget + 8,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
});
