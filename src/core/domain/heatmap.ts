import {
  addDaysIso,
  getLocalIsoDate,
  getWeekStartIso,
} from '../../shared/utils/date';
import { DayActivity } from './logService';

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatCell {
  date: string;
  level: HeatLevel;
  sets: number;
  exercises: number;
  isFuture: boolean;
}

export interface HeatStats {
  thisWeek: number;
  thisMonth: number;
  weekStreak: number;
}

/** Soglie (serie totali nel giorno) per i 4 livelli di colore. */
export function getHeatLevel(sets: number): HeatLevel {
  if (sets <= 0) return 0;
  if (sets <= 5) return 1;
  if (sets <= 11) return 2;
  if (sets <= 17) return 3;
  return 4;
}

export function toActivityMap(list: DayActivity[]): Map<string, DayActivity> {
  return new Map(list.map((a) => [a.date, a]));
}

/** Primo giorno (lunedì) mostrato dalla griglia. */
export function getGridStartIso(todayIso: string, weeks: number): string {
  return addDaysIso(getWeekStartIso(todayIso), -(weeks - 1) * 7);
}

/**
 * Griglia stile GitHub: `weeks` colonne (settimane, da lunedì) x 7 righe.
 * I giorni dopo oggi sono marcati isFuture.
 */
export function buildHeatmapGrid(
  todayIso: string,
  weeks: number,
  activity: Map<string, DayActivity>
): HeatCell[][] {
  const start = getGridStartIso(todayIso, weeks);
  const grid: HeatCell[][] = [];
  for (let w = 0; w < weeks; w++) {
    const column: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDaysIso(start, w * 7 + d);
      const a = activity.get(date);
      column.push({
        date,
        level: a ? getHeatLevel(a.sets) : 0,
        sets: a?.sets ?? 0,
        exercises: a?.exercises ?? 0,
        isFuture: date > todayIso,
      });
    }
    grid.push(column);
  }
  return grid;
}

function weekHasWorkout(
  weekStartIso: string,
  activity: Map<string, DayActivity>
): boolean {
  for (let i = 0; i < 7; i++) {
    if (activity.has(addDaysIso(weekStartIso, i))) return true;
  }
  return false;
}

export function computeHeatStats(
  todayIso: string,
  activity: Map<string, DayActivity>
): HeatStats {
  const weekStart = getWeekStartIso(todayIso);
  let thisWeek = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDaysIso(weekStart, i);
    if (d <= todayIso && activity.has(d)) thisWeek++;
  }

  const monthPrefix = todayIso.slice(0, 7);
  let thisMonth = 0;
  for (const date of activity.keys()) {
    if (date.startsWith(monthPrefix) && date <= todayIso) thisMonth++;
  }

  // Streak in settimane consecutive con almeno un allenamento.
  // Se la settimana corrente è ancora vuota non spezza la serie.
  let cursor = weekStart;
  if (!weekHasWorkout(cursor, activity)) cursor = addDaysIso(cursor, -7);
  let weekStreak = 0;
  while (weekStreak < 520 && weekHasWorkout(cursor, activity)) {
    weekStreak++;
    cursor = addDaysIso(cursor, -7);
  }

  return { thisWeek, thisMonth, weekStreak };
}

export function getTodayIso(): string {
  return getLocalIsoDate();
}
