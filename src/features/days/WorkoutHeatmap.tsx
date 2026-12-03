import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, Pressable } from 'react-native';
import { useApp } from '../../core/di/AppContext';
import {
  buildHeatmapGrid,
  computeHeatStats,
  HeatCell,
} from '../../core/domain/heatmap';
import { DayActivity } from '../../core/domain/logService';
import { strings } from '../../shared/strings/it';
import { radius, spacing, typography } from '../../shared/theme/tokens';
import {
  formatShortDateIt,
  getLocalIsoDate,
  getMonthShortIt,
  parseIsoDate,
} from '../../shared/utils/date';

export const HEATMAP_WEEKS = 18;
const GAP = 3;
const LABEL_W = 26;
const WEEKDAY_LABELS: Record<number, string> = { 0: 'Lun', 2: 'Mer', 4: 'Ven' };

interface Props {
  activity: Map<string, DayActivity>;
}

export function WorkoutHeatmap({ activity }: Props) {
  const { colors } = useApp();
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<HeatCell | null>(null);

  const todayIso = getLocalIsoDate();
  const grid = useMemo(
    () => buildHeatmapGrid(todayIso, HEATMAP_WEEKS, activity),
    [todayIso, activity]
  );
  const stats = useMemo(
    () => computeHeatStats(todayIso, activity),
    [todayIso, activity]
  );

  // Larghezza disponibile = schermo - padding schermo - padding card - colonna etichette
  const available = width - spacing.lg * 2 - spacing.md * 2 - LABEL_W;
  const cell = Math.max(
    8,
    Math.floor((available - GAP * (HEATMAP_WEEKS - 1)) / HEATMAP_WEEKS)
  );
  const step = cell + GAP;

  // Etichette dei mesi: compaiono sulla colonna in cui il mese cambia
  const monthLabels = grid
    .map((col, i) => {
      const month = parseIsoDate(col[0].date).getMonth();
      const prev = i > 0 ? parseIsoDate(grid[i - 1][0].date).getMonth() : -1;
      return month !== prev ? { i, label: getMonthShortIt(month) } : null;
    })
    .filter((m): m is { i: number; label: string } => m !== null)
    // evita sovrapposizioni con l'etichetta successiva troppo vicina
    .filter((m, idx, arr) => idx === arr.length - 1 || arr[idx + 1].i - m.i >= 3);

  const caption = selected
    ? selected.level === 0
      ? `${formatShortDateIt(selected.date, todayIso)} · ${strings.heatmap.emptyCell}`
      : `${formatShortDateIt(selected.date, todayIso)} · ${strings.heatmap.cellSummary(
          selected.sets,
          selected.exercises
        )}`
    : strings.heatmap.hint;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
        {strings.heatmap.title}
      </Text>

      <View style={styles.statsRow}>
        <Stat
          value={stats.thisWeek}
          label={strings.heatmap.thisWeek}
          color={colors}
        />
        <Stat
          value={stats.thisMonth}
          label={strings.heatmap.thisMonth}
          color={colors}
        />
        <Stat
          value={stats.weekStreak}
          label={`${strings.heatmap.streak} (${strings.heatmap.streakUnit(
            stats.weekStreak
          )})`}
          color={colors}
        />
      </View>

      <View style={styles.gridWrap}>
        <View style={{ width: LABEL_W }}>
          <View style={{ height: 14 }} />
          {Array.from({ length: 7 }).map((_, row) => (
            <View
              key={row}
              style={{
                height: cell,
                marginBottom: row < 6 ? GAP : 0,
                justifyContent: 'center',
              }}
            >
              {WEEKDAY_LABELS[row] && (
                <Text
                  style={[styles.axisLabel, { color: colors.textMuted }]}
                  numberOfLines={1}
                >
                  {WEEKDAY_LABELS[row]}
                </Text>
              )}
            </View>
          ))}
        </View>

        <View>
          <View style={{ height: 14, width: step * HEATMAP_WEEKS }}>
            {monthLabels.map((m) => (
              <Text
                key={m.i}
                numberOfLines={1}
                style={[
                  styles.axisLabel,
                  { color: colors.textMuted, position: 'absolute', left: m.i * step },
                ]}
              >
                {m.label}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: GAP }}>
            {grid.map((col, ci) => (
              <View key={ci} style={{ gap: GAP }}>
                {col.map((c) => {
                  const isSelected = selected?.date === c.date;
                  return (
                    <Pressable
                      key={c.date}
                      disabled={c.isFuture}
                      onPress={() => setSelected(isSelected ? null : c)}
                      style={{
                        width: cell,
                        height: cell,
                        borderRadius: Math.max(2, Math.round(cell / 4)),
                        backgroundColor: c.isFuture
                          ? 'transparent'
                          : colors.heat[c.level],
                        borderWidth: isSelected ? 1.5 : 0,
                        borderColor: colors.textPrimary,
                      }}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Text
          style={[typography.small, { color: colors.textSecondary, flex: 1 }]}
          numberOfLines={1}
        >
          {caption}
        </Text>
        <View style={styles.legend}>
          <Text style={[styles.axisLabel, { color: colors.textMuted }]}>
            {strings.heatmap.less}
          </Text>
          {colors.heat.map((h, i) => (
            <View
              key={i}
              style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: h }}
            />
          ))}
          <Text style={[styles.axisLabel, { color: colors.textMuted }]}>
            {strings.heatmap.more}
          </Text>
        </View>
      </View>
    </View>
  );
}

function Stat({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color: { textPrimary: string; textMuted: string; accent: string };
}) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color: color.accent }]}>{value}</Text>
      <Text style={[styles.axisLabel, { color: color.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  stat: { flex: 1 },
  statValue: { fontSize: 26, fontWeight: '800', lineHeight: 30 },
  gridWrap: { flexDirection: 'row' },
  axisLabel: { fontSize: 10, lineHeight: 14 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 3 },
});
