import { describe, expect, it } from 'vitest';
import {
  buildHeatmapGrid,
  computeHeatStats,
  getHeatLevel,
  toActivityMap,
} from '../heatmap';

// 2026-12-03 è un giovedì
const TODAY = '2026-12-03';

const act = (date: string, sets = 12) => ({ date, exercises: 4, sets });

describe('heatmap', () => {
  it('maps sets to 5 levels', () => {
    expect(getHeatLevel(0)).toBe(0);
    expect(getHeatLevel(3)).toBe(1);
    expect(getHeatLevel(8)).toBe(2);
    expect(getHeatLevel(15)).toBe(3);
    expect(getHeatLevel(24)).toBe(4);
  });

  it('builds a Monday-first grid ending with the current week', () => {
    const grid = buildHeatmapGrid(TODAY, 4, toActivityMap([act('2026-12-01', 20)]));
    expect(grid).toHaveLength(4);
    expect(grid.every((c) => c.length === 7)).toBe(true);
    // ultima colonna: lun 30 nov .. dom 6 dic
    expect(grid[3][0].date).toBe('2026-11-30');
    expect(grid[3][1].date).toBe('2026-12-01');
    expect(grid[3][1].level).toBe(4);
    expect(grid[3][3].isFuture).toBe(false); // oggi (gio)
    expect(grid[3][4].isFuture).toBe(true); // domani
    expect(grid[0][0].date).toBe('2026-11-09');
  });

  it('computes week, month and week-streak stats', () => {
    const map = toActivityMap([
      act('2026-12-01'),
      act('2026-12-03'),
      act('2026-11-25'),
      act('2026-11-18'),
    ]);
    const stats = computeHeatStats(TODAY, map);
    expect(stats.thisWeek).toBe(2);
    expect(stats.thisMonth).toBe(2);
    expect(stats.weekStreak).toBe(3);
  });

  it('does not break the streak when the current week is still empty', () => {
    const map = toActivityMap([act('2026-11-25'), act('2026-11-18')]);
    const stats = computeHeatStats(TODAY, map);
    expect(stats.thisWeek).toBe(0);
    expect(stats.weekStreak).toBe(2);
  });

  it('breaks the streak after a fully empty week', () => {
    const map = toActivityMap([act('2026-12-02'), act('2026-11-11')]);
    expect(computeHeatStats(TODAY, map).weekStreak).toBe(1);
  });
});
