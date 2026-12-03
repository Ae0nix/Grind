import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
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
import { LogEntry, SetRecord } from '../../core/models/entities';
import { RootStackParamList } from '../../navigation/types';
import { strings } from '../../shared/strings/it';
import { radius, spacing, typography } from '../../shared/theme/tokens';
import { SetEditorModal } from '../log/SetEditorModal';
import { AddVariantModal } from '../variants/AddVariantModal';
import { ExerciseBlock, ExercisePageData } from './ExerciseBlock';

type Props = NativeStackScreenProps<RootStackParamList, 'DayDetail'>;

interface ActiveSetEditorState {
  exerciseId: string;
  variantId: string | null;
  displayName: string;
  date: string;
  initialSets: SetRecord[];
  lastEntrySets: SetRecord[] | null;
  existingEntryId: string | null;
}

export function DayDetailScreen({ route, navigation }: Props) {
  const { dayId, dayTitle } = route.params;
  const { container, colors } = useApp();
  const insets = useSafeAreaInsets();

  const [blocks, setBlocks] = useState<ExercisePageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [reorderMode, setReorderMode] = useState(false);
  const [editorState, setEditorState] = useState<ActiveSetEditorState | null>(
    null
  );
  const [addVariantExerciseId, setAddVariantExerciseId] = useState<
    string | null
  >(null);

  const loadDayData = useCallback(async () => {
    try {
      const exercises = await container.exerciseService.listExercises(dayId);
      const loaded: ExercisePageData[] = await Promise.all(
        exercises.map(async (exercise) => {
          const variants = await container.variantService.listVariants(
            exercise.id
          );
          const principalEntries =
            await container.logService.getLastThreeEntries(exercise.id, null);

          const entriesByPage: Record<string, LogEntry[]> = {
            principal: principalEntries,
          };

          await Promise.all(
            variants.map(async (v) => {
              entriesByPage[v.id] =
                await container.logService.getLastThreeEntries(
                  exercise.id,
                  v.id
                );
            })
          );

          const lastUsedVariant =
            await container.logService.getLastUsedVariant(exercise.id);

          return {
            exercise,
            variants,
            entriesByPage,
            lastUsedVariant,
            hasAnyPrincipalEntry: principalEntries.length > 0,
          };
        })
      );
      setBlocks(loaded);
    } finally {
      setLoading(false);
    }
  }, [container, dayId]);

  useFocusEffect(
    useCallback(() => {
      loadDayData();
    }, [loadDayData])
  );

  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: dayTitle,
      headerRight: () => (
        <View style={styles.headerActions}>
          {blocks.length > 1 && (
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
        </View>
      ),
    });
  }, [navigation, dayTitle, colors, blocks.length, reorderMode]);

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setBlocks(next);
    await container.exerciseService.reorderExercises(
      dayId,
      next.map((b) => b.exercise.id)
    );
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
      <FlatList
        data={blocks}
        keyExtractor={(item) => item.exercise.id}
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        contentContainerStyle={{
          paddingTop: spacing.md,
          paddingBottom: insets.bottom + spacing.lg,
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={[typography.body, { color: colors.textMuted }]}>
              {strings.exercises.emptyDay}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <ExerciseBlock
            data={item}
            reorderMode={reorderMode}
            isFirst={index === 0}
            isLast={index === blocks.length - 1}
            onMoveUp={() => handleMove(index, -1)}
            onMoveDown={() => handleMove(index, 1)}
            onEditExercise={() =>
              navigation.navigate('ExerciseEdit', {
                dayId,
                exerciseId: item.exercise.id,
              })
            }
            onOpenSetEditor={(params) =>
              setEditorState({
                exerciseId: item.exercise.id,
                ...params,
              })
            }
            onOpenAddVariant={() => setAddVariantExerciseId(item.exercise.id)}
          />
        )}
        ListFooterComponent={
          <Pressable
            onPress={() => navigation.navigate('ExerciseEdit', { dayId })}
            style={[styles.addRow, { borderColor: colors.border }]}
          >
            <Text style={[typography.bodyStrong, { color: colors.accent }]}>
              {strings.exercises.addExercise}
            </Text>
          </Pressable>
        }
      />

      {editorState && (
        <SetEditorModal
          visible={true}
          exerciseName={editorState.displayName}
          date={editorState.date}
          initialSets={editorState.initialSets}
          lastEntrySets={editorState.lastEntrySets}
          isExistingEntry={editorState.existingEntryId !== null}
          onClose={() => setEditorState(null)}
          onSave={async (sets) => {
            await container.logService.saveEntry({
              exerciseId: editorState.exerciseId,
              variantId: editorState.variantId,
              date: editorState.date,
              sets,
            });
            await loadDayData();
          }}
          onDelete={
            editorState.existingEntryId
              ? async () => {
                  await container.logService.deleteEntry(
                    editorState.existingEntryId!
                  );
                  await loadDayData();
                }
              : undefined
          }
        />
      )}

      <AddVariantModal
        visible={addVariantExerciseId !== null}
        onClose={() => setAddVariantExerciseId(null)}
        onSave={async (name, notes) => {
          if (!addVariantExerciseId) return;
          await container.variantService.addVariant({
            exerciseId: addVariantExerciseId,
            name,
            notes,
          });
          await loadDayData();
        }}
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
  },
  headerBtn: {
    minWidth: spacing.minTouchTarget,
    minHeight: spacing.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyBox: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  addRow: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    minHeight: spacing.minTouchTarget + 8,
    borderRadius: radius.row,
    borderWidth: 1,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
