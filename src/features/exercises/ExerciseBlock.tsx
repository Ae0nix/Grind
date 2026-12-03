import React, { useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useApp } from '../../core/di/AppContext';
import {
  formatSetsSummary,
  LastUsedVariantInfo,
} from '../../core/domain/logService';
import { MAX_VARIANTS_PER_EXERCISE } from '../../core/domain/variantService';
import {
  Exercise,
  LogEntry,
  SetRecord,
  Variant,
} from '../../core/models/entities';
import { strings } from '../../shared/strings/it';
import { radius, spacing, typography } from '../../shared/theme/tokens';
import { formatShortDateIt, getLocalIsoDate } from '../../shared/utils/date';

export interface ExercisePageData {
  exercise: Exercise;
  variants: Variant[];
  /** Key: 'principal' | variantId */
  entriesByPage: Record<string, LogEntry[]>;
  lastUsedVariant: LastUsedVariantInfo | null;
  hasAnyPrincipalEntry: boolean;
}

interface ExerciseBlockProps {
  data: ExercisePageData;
  reorderMode: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEditExercise: () => void;
  onOpenSetEditor: (params: {
    variantId: string | null;
    displayName: string;
    date: string;
    initialSets: SetRecord[];
    lastEntrySets: SetRecord[] | null;
    existingEntryId: string | null;
  }) => void;
  onOpenAddVariant: () => void;
}

export function ExerciseBlock({
  data,
  reorderMode,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onEditExercise,
  onOpenSetEditor,
  onOpenAddVariant,
}: ExerciseBlockProps) {
  const { colors } = useApp();
  const { width: windowWidth } = useWindowDimensions();
  // Larghezza reale di una pagina = larghezza interna della card (misurata)
  const [pageWidth, setPageWidth] = useState(windowWidth - spacing.lg * 2);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [currentPage, setCurrentPage] = useState(0);

  const { exercise, variants, entriesByPage, lastUsedVariant, hasAnyPrincipalEntry } =
    data;
  const todayIso = getLocalIsoDate();
  const canAddVariant = variants.length < MAX_VARIANTS_PER_EXERCISE;

  // Pages: [principal, ...variants, ...(canAddVariant ? [add] : [])]
  const totalContentPages = 1 + variants.length;
  const totalPages = totalContentPages + (canAddVariant ? 1 : 0);

  // Determine which page index was last used (for the filled dot indicator F-18)
  let lastUsedPageIndex: number | null = null;
  if (lastUsedVariant) {
    const idx = variants.findIndex((v) => v.id === lastUsedVariant.variantId);
    if (idx !== -1) {
      lastUsedPageIndex = idx + 1;
    }
  } else if (hasAnyPrincipalEntry) {
    lastUsedPageIndex = 0;
  }

  const scrollToPage = (pageIndex: number) => {
    scrollRef.current?.scrollTo({
      x: pageIndex * pageWidth,
      animated: true,
    });
    setCurrentPage(pageIndex);
  };

  const handleMomentumScrollEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const page = Math.round(offsetX / Math.max(1, pageWidth));
    setCurrentPage(page);
  };

  const renderHistoryBlock = (
    variantId: string | null,
    displayName: string
  ) => {
    const key = variantId ?? 'principal';
    const entries = entriesByPage[key] ?? [];
    const todayEntry = entries.find((e) => e.date === todayIso);
    const mostRecentSets = entries.length > 0 ? entries[0].sets : null;

    return (
      <View style={styles.historyList}>
        {!todayEntry && (
          <Pressable
            onPress={() =>
              onOpenSetEditor({
                variantId,
                displayName,
                date: todayIso,
                initialSets: [],
                lastEntrySets: mostRecentSets,
                existingEntryId: null,
              })
            }
            style={styles.historyRow}
          >
            <Text
              style={[
                typography.small,
                styles.dateCol,
                { color: colors.accent, fontWeight: '600' },
              ]}
            >
              {strings.exercises.todayRowLabel}
            </Text>
            <Text style={[typography.body, { color: colors.textMuted }]}>
              {strings.exercises.todayRowPlaceholder}
            </Text>
          </Pressable>
        )}

        {entries.map((entry) => {
          const isToday = entry.date === todayIso;
          return (
            <Pressable
              key={entry.id}
              disabled={!isToday}
              onPress={
                isToday
                  ? () =>
                      onOpenSetEditor({
                        variantId,
                        displayName,
                        date: entry.date,
                        initialSets: entry.sets,
                        lastEntrySets: mostRecentSets,
                        existingEntryId: entry.id,
                      })
                  : undefined
              }
              style={styles.historyRow}
            >
              <Text
                style={[
                  typography.small,
                  styles.dateCol,
                  { color: isToday ? colors.accent : colors.textMuted },
                ]}
              >
                {formatShortDateIt(entry.date, todayIso)}
              </Text>
              <Text
                style={[typography.body, { color: colors.textPrimary, flex: 1 }]}
              >
                {formatSetsSummary(entry.sets)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      {reorderMode ? (
        <View style={styles.reorderRow}>
          <View style={{ flex: 1 }}>
            <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
              {exercise.name}
            </Text>
            <Text style={[typography.small, { color: colors.textMuted }]}>
              {strings.exercises.targetLabel(
                exercise.targetSets,
                exercise.targetRepsMin,
                exercise.targetRepsMax
              )}
            </Text>
          </View>
          <View style={styles.reorderButtons}>
            <Pressable
              onPress={onMoveUp}
              disabled={isFirst}
              style={[styles.reorderBtn, { opacity: isFirst ? 0.3 : 1 }]}
            >
              <Text style={[typography.bodyStrong, { color: colors.accent }]}>
                ↑
              </Text>
            </Pressable>
            <Pressable
              onPress={onMoveDown}
              disabled={isLast}
              style={[styles.reorderBtn, { opacity: isLast ? 0.3 : 1 }]}
            >
              <Text style={[typography.bodyStrong, { color: colors.accent }]}>
                ↓
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            scrollEventThrottle={16}
            onLayout={(e) => setPageWidth(e.nativeEvent.layout.width)}
          >
            {/* Page 0: Principal Exercise */}
            <View style={[styles.page, { width: pageWidth }]}>
              <View style={styles.titleRow}>
                <View style={styles.titleLeft}>
                  <Text
                    style={[
                      typography.bodyStrong,
                      { color: colors.textPrimary },
                    ]}
                  >
                    {exercise.name}
                  </Text>
                  <Text
                    style={[
                      typography.small,
                      { color: colors.textSecondary, marginLeft: spacing.sm },
                    ]}
                  >
                    {strings.exercises.targetLabel(
                      exercise.targetSets,
                      exercise.targetRepsMin,
                      exercise.targetRepsMax
                    )}
                  </Text>
                </View>
                <Pressable
                  onPress={onEditExercise}
                  style={styles.editBtn}
                  hitSlop={8}
                >
                  <Text style={[typography.small, { color: colors.textMuted }]}>
                    {strings.common.edit}
                  </Text>
                </Pressable>
              </View>

              {exercise.notes.length > 0 && (
                <Text
                  style={[
                    typography.small,
                    styles.notes,
                    { color: colors.textMuted },
                  ]}
                >
                  {exercise.notes}
                </Text>
              )}

              {/* F-18: Last used variant indicator */}
              {lastUsedVariant && (
                <Pressable
                  onPress={() => {
                    const targetIdx = variants.findIndex(
                      (v) => v.id === lastUsedVariant.variantId
                    );
                    if (targetIdx !== -1) {
                      scrollToPage(targetIdx + 1);
                    }
                  }}
                  style={styles.lastVariantBanner}
                >
                  <Text style={[typography.small, { color: colors.accent }]}>
                    {strings.exercises.lastVariantBanner(
                      lastUsedVariant.variantName,
                      lastUsedVariant.slot
                    )}
                  </Text>
                </Pressable>
              )}

              {renderHistoryBlock(null, exercise.name)}
            </View>

            {/* Pages 1..N: Variants */}
            {variants.map((variant) => (
              <View
                key={variant.id}
                style={[styles.page, { width: pageWidth }]}
              >
                <View style={styles.titleRow}>
                  <View style={styles.titleLeft}>
                    <Text
                      style={[
                        typography.bodyStrong,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {variant.name}
                    </Text>
                    <Text
                      style={[
                        typography.small,
                        { color: colors.accent, marginLeft: spacing.sm },
                      ]}
                    >
                      {strings.exercises.variantLabel(variant.slot)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={onEditExercise}
                    style={styles.editBtn}
                    hitSlop={8}
                  >
                    <Text
                      style={[typography.small, { color: colors.textMuted }]}
                    >
                      {strings.common.edit}
                    </Text>
                  </Pressable>
                </View>

                {variant.notes.length > 0 && (
                  <Text
                    style={[
                      typography.small,
                      styles.notes,
                      { color: colors.textMuted },
                    ]}
                  >
                    {variant.notes}
                  </Text>
                )}

                {renderHistoryBlock(variant.id, variant.name)}
              </View>
            ))}

            {/* Last page: + Add Variant (if < 3) */}
            {canAddVariant && (
              <View
                style={[
                  styles.page,
                  styles.addVariantPage,
                  { width: pageWidth },
                ]}
              >
                <Pressable
                  onPress={onOpenAddVariant}
                  style={[
                    styles.addVariantBtn,
                    { borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={[typography.bodyStrong, { color: colors.accent }]}
                  >
                    {strings.exercises.addVariantButton}
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>

          {/* Page indicator dots */}
          {totalPages > 1 && (
            <View style={styles.dotsRow}>
              {Array.from({ length: totalPages }).map((_, idx) => {
                const isActive = idx === currentPage;
                const isLastUsed = idx === lastUsedPageIndex;
                const isAddPage = canAddVariant && idx === totalPages - 1;
                return (
                  <Pressable
                    key={idx}
                    onPress={() => scrollToPage(idx)}
                    hitSlop={8}
                    style={styles.dotTap}
                  >
                    <Text
                      style={[
                        styles.dotSymbol,
                        {
                          color: isActive
                            ? colors.textPrimary
                            : isLastUsed
                              ? colors.accent
                              : colors.textMuted,
                          opacity: isActive ? 1 : 0.65,
                        },
                      ]}
                    >
                      {isAddPage ? '+' : isLastUsed ? '●' : '○'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  page: {
    paddingHorizontal: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    flex: 1,
  },
  editBtn: {
    minWidth: spacing.minTouchTarget,
    minHeight: 32,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  notes: {
    marginTop: 2,
    marginBottom: spacing.xs,
  },
  lastVariantBanner: {
    paddingVertical: 4,
    marginBottom: spacing.xs,
  },
  historyList: {
    marginTop: spacing.xs,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: spacing.minTouchTarget - 6,
    paddingVertical: 4,
  },
  dateCol: {
    width: 64,
  },
  addVariantPage: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 110,
  },
  addVariantBtn: {
    minHeight: spacing.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.row,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xs,
    gap: 10,
  },
  dotTap: {
    padding: 4,
  },
  dotSymbol: {
    fontSize: 11,
  },
  reorderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    minHeight: spacing.minTouchTarget,
  },
  reorderButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  reorderBtn: {
    width: spacing.minTouchTarget,
    height: spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
