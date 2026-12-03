import { describe, expect, it, beforeEach } from 'vitest';
import {
  BackupPayload,
  Day,
  Exercise,
  LogEntry,
  Variant,
} from '../../models/entities';
import {
  BackupRepository,
  DayRepository,
  ExerciseRepository,
  LogRepository,
  VariantRepository,
} from '../../repositories/interfaces';
import { DayService, IdClock } from '../dayService';
import { ExerciseService } from '../exerciseService';
import { formatSetsSummary, LogService } from '../logService';
import {
  MAX_VARIANTS_PER_EXERCISE,
  VariantLimitError,
  VariantService,
} from '../variantService';
import { BackupService, InvalidBackupError } from '../backupService';

class InMemoryStore
  implements
    DayRepository,
    ExerciseRepository,
    VariantRepository,
    LogRepository,
    BackupRepository
{
  days = new Map<string, Day>();
  exercises = new Map<string, Exercise>();
  variants = new Map<string, Variant>();
  logs = new Map<string, LogEntry>();

  // DayRepository
  async listActive(): Promise<Day[]> {
    return [...this.days.values()]
      .filter((d) => d.deletedAt === null)
      .sort((a, b) => a.order - b.order);
  }
  async getById(id: string): Promise<any> {
    return (
      this.days.get(id) ??
      this.exercises.get(id) ??
      this.variants.get(id) ??
      null
    );
  }
  async save(entity: any): Promise<void> {
    if ('weekday' in entity) this.days.set(entity.id, entity);
    else if ('targetSets' in entity) this.exercises.set(entity.id, entity);
    else if ('slot' in entity) this.variants.set(entity.id, entity);
    else if ('sets' in entity) this.logs.set(entity.id, entity);
  }
  async saveMany(items: any[]): Promise<void> {
    for (const item of items) await this.save(item);
  }
  async softDelete(id: string, deletedAt: string): Promise<void> {
    const d = this.days.get(id);
    if (d) this.days.set(id, { ...d, deletedAt, updatedAt: deletedAt });
    const e = this.exercises.get(id);
    if (e) this.exercises.set(id, { ...e, deletedAt, updatedAt: deletedAt });
    const v = this.variants.get(id);
    if (v) this.variants.set(id, { ...v, deletedAt, updatedAt: deletedAt });
    const l = this.logs.get(id);
    if (l) this.logs.set(id, { ...l, deletedAt, updatedAt: deletedAt });
  }

  // ExerciseRepository
  async listActiveByDay(dayId: string): Promise<Exercise[]> {
    return [...this.exercises.values()]
      .filter((e) => e.dayId === dayId && e.deletedAt === null)
      .sort((a, b) => a.order - b.order);
  }

  // VariantRepository
  async listActiveByExercise(exerciseId: string): Promise<Variant[]> {
    return [...this.variants.values()]
      .filter((v) => v.exerciseId === exerciseId && v.deletedAt === null)
      .sort((a, b) => a.slot - b.slot);
  }

  // LogRepository
  async getLastThree(
    exerciseId: string,
    variantId: string | null
  ): Promise<LogEntry[]> {
    return [...this.logs.values()]
      .filter(
        (l) =>
          l.exerciseId === exerciseId &&
          l.variantId === variantId &&
          l.deletedAt === null
      )
      .sort((a, b) =>
        a.date !== b.date
          ? b.date.localeCompare(a.date)
          : b.updatedAt.localeCompare(a.updatedAt)
      )
      .slice(0, 3);
  }

  async getByDate(
    exerciseId: string,
    variantId: string | null,
    date: string
  ): Promise<LogEntry | null> {
    return (
      [...this.logs.values()].find(
        (l) =>
          l.exerciseId === exerciseId &&
          l.variantId === variantId &&
          l.date === date &&
          l.deletedAt === null
      ) ?? null
    );
  }

  async listActiveSince(fromDate: string): Promise<LogEntry[]> {
    return [...this.logs.values()].filter(
      (l) => l.deletedAt === null && l.date >= fromDate
    );
  }

  async getMostRecentForExercise(exerciseId: string): Promise<LogEntry | null> {
    const sorted = [...this.logs.values()]
      .filter((l) => l.exerciseId === exerciseId && l.deletedAt === null)
      .sort((a, b) =>
        a.date !== b.date
          ? b.date.localeCompare(a.date)
          : b.updatedAt.localeCompare(a.updatedAt)
      );
    return sorted[0] ?? null;
  }

  async softDeleteByVariant(
    variantId: string,
    deletedAt: string
  ): Promise<void> {
    for (const [id, l] of this.logs.entries()) {
      if (l.variantId === variantId && l.deletedAt === null) {
        this.logs.set(id, { ...l, deletedAt, updatedAt: deletedAt });
      }
    }
  }

  // BackupRepository
  async exportAll(): Promise<BackupPayload> {
    return {
      schemaVersion: 1,
      exportedAt: '2026-12-01T12:00:00.000Z',
      deviceId: 'test-device',
      days: [...this.days.values()],
      exercises: [...this.exercises.values()],
      variants: [...this.variants.values()],
      logEntries: [...this.logs.values()],
    };
  }

  async replaceAll(payload: BackupPayload): Promise<void> {
    this.days.clear();
    this.exercises.clear();
    this.variants.clear();
    this.logs.clear();
    for (const d of payload.days) this.days.set(d.id, d);
    for (const e of payload.exercises) this.exercises.set(e.id, e);
    for (const v of payload.variants) this.variants.set(v.id, v);
    for (const l of payload.logEntries) this.logs.set(l.id, l);
  }
}

function makeClock(): IdClock & { advanceMs: (ms: number) => void } {
  let seq = 0;
  let timeMs = Date.parse('2026-12-01T10:00:00.000Z');
  return {
    nextId: () => `id-${++seq}`,
    now: () => {
      timeMs += 1000;
      return new Date(timeMs).toISOString();
    },
    advanceMs: (ms: number) => {
      timeMs += ms;
    },
  };
}

describe('Domain Services', () => {
  let store: InMemoryStore;
  let clock: ReturnType<typeof makeClock>;
  let dayService: DayService;
  let exerciseService: ExerciseService;
  let variantService: VariantService;
  let logService: LogService;
  let backupService: BackupService;

  beforeEach(() => {
    store = new InMemoryStore();
    clock = makeClock();
    // Separate typed facades over the in-memory store
    const dayRepo: DayRepository = {
      listActive: () => store.listActive(),
      getById: (id) => Promise.resolve(store.days.get(id) ?? null),
      save: (d) => store.save(d),
      saveMany: (ds) => store.saveMany(ds),
      softDelete: (id, at) => store.softDelete(id, at),
    };
    const exerciseRepo: ExerciseRepository = {
      listActiveByDay: (dayId) => store.listActiveByDay(dayId),
      getById: (id) => Promise.resolve(store.exercises.get(id) ?? null),
      save: (e) => store.save(e),
      saveMany: (es) => store.saveMany(es),
      softDelete: (id, at) => store.softDelete(id, at),
    };
    const variantRepo: VariantRepository = {
      listActiveByExercise: (exId) => store.listActiveByExercise(exId),
      getById: (id) => Promise.resolve(store.variants.get(id) ?? null),
      save: (v) => store.save(v),
      softDelete: (id, at) => store.softDelete(id, at),
    };

    dayService = new DayService(dayRepo, clock);
    exerciseService = new ExerciseService(exerciseRepo, clock);
    variantService = new VariantService(variantRepo, store, clock);
    logService = new LogService(store, variantRepo, clock);
    backupService = new BackupService(store);
  });

  it('enforces max 3 variants per exercise and frees slot + deletes history on delete', async () => {
    const day = await dayService.createDay({ title: 'Lunedì' });
    const ex = await exerciseService.createExercise({
      dayId: day.id,
      name: 'Panca piana',
      targetSets: 4,
      targetRepsMin: 6,
      targetRepsMax: 8,
    });

    const v1 = await variantService.addVariant({
      exerciseId: ex.id,
      name: 'Manubri',
    });
    const v2 = await variantService.addVariant({
      exerciseId: ex.id,
      name: 'Chest press macchina',
    });
    const v3 = await variantService.addVariant({
      exerciseId: ex.id,
      name: 'Multipower',
    });

    expect(v1.slot).toBe(1);
    expect(v2.slot).toBe(2);
    expect(v3.slot).toBe(3);

    await expect(
      variantService.addVariant({ exerciseId: ex.id, name: 'Quarta' })
    ).rejects.toThrow(VariantLimitError);
    expect((await variantService.listVariants(ex.id)).length).toBe(
      MAX_VARIANTS_PER_EXERCISE
    );

    // Log an entry on v2, then delete v2 -> history is soft-deleted and slot 2 is freed
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: v2.id,
      date: '2026-11-30',
      sets: [{ weightKg: 60, reps: 8 }],
    });
    await variantService.deleteVariant(v2.id);

    expect(await logService.getLastThreeEntries(ex.id, v2.id)).toHaveLength(0);
    const v4 = await variantService.addVariant({
      exerciseId: ex.id,
      name: 'Panca declinata',
    });
    expect(v4.slot).toBe(2);
  });

  it('returns last 3 entries newest-first while preserving full history (D-01)', async () => {
    const day = await dayService.createDay({ title: 'Lunedì' });
    const ex = await exerciseService.createExercise({
      dayId: day.id,
      name: 'T-Bar Row',
      targetSets: 4,
      targetRepsMin: 6,
      targetRepsMax: 8,
    });

    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-11-01',
      sets: [{ weightKg: 30, reps: 10 }],
    });
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-11-08',
      sets: [{ weightKg: 32.5, reps: 10 }],
    });
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-11-15',
      sets: [{ weightKg: 35, reps: 8 }],
    });
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-11-22',
      sets: [{ weightKg: 40, reps: 6 }],
    });

    const lastThree = await logService.getLastThreeEntries(ex.id, null);
    expect(lastThree.map((e) => e.date)).toEqual([
      '2026-11-22',
      '2026-11-15',
      '2026-11-08',
    ]);
    // Full history preserved in store (4 entries)
    expect(store.logs.size).toBe(4);
  });

  it('updates existing entry instead of duplicating on the same date', async () => {
    const day = await dayService.createDay({ title: 'Martedì' });
    const ex = await exerciseService.createExercise({
      dayId: day.id,
      name: 'Leg press',
      targetSets: 3,
      targetRepsMin: 10,
      targetRepsMax: 12,
    });

    const first = await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-12-01',
      sets: [{ weightKg: 100, reps: 10 }],
    });
    const updated = await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-12-01',
      sets: [
        { weightKg: 100, reps: 10 },
        { weightKg: 110, reps: 8 },
      ],
    });

    expect(updated.id).toBe(first.id);
    const entries = await logService.getLastThreeEntries(ex.id, null);
    expect(entries).toHaveLength(1);
    expect(entries[0].sets).toHaveLength(2);
  });

  it('tracks last used variant and resolves same-day tie by updatedAt (F-18, F-19)', async () => {
    const day = await dayService.createDay({ title: 'Venerdì' });
    const ex = await exerciseService.createExercise({
      dayId: day.id,
      name: 'Lat machine',
      targetSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 10,
    });
    const v1 = await variantService.addVariant({
      exerciseId: ex.id,
      name: 'Lat presa neutra',
    });

    // Principal first
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-12-01',
      sets: [{ weightKg: 45, reps: 10 }],
    });
    expect(await logService.getLastUsedVariant(ex.id)).toBeNull();

    // Variant logged later on the same day -> variant becomes last used
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: v1.id,
      date: '2026-12-01',
      sets: [{ weightKg: 50, reps: 8 }],
    });
    expect(await logService.getLastUsedVariant(ex.id)).toEqual({
      variantId: v1.id,
      variantName: 'Lat presa neutra',
      slot: 1,
    });

    // Principal logged on a newer date -> resets lastUsedVariant to null
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: null,
      date: '2026-12-08',
      sets: [{ weightKg: 47.5, reps: 10 }],
    });
    expect(await logService.getLastUsedVariant(ex.id)).toBeNull();
  });

  it('formats sets summary in compact Italian notepad notation', () => {
    expect(
      formatSetsSummary([
        { weightKg: 30, reps: 10 },
        { weightKg: 52.5, reps: 8 },
        { weightKg: 40, reps: 5 },
      ])
    ).toBe('30×10 · 52,5×8 · 40×5');
  });

  it('exports and imports versioned JSON backups and rejects invalid ones', async () => {
    const day = await dayService.createDay({ title: 'Giovedì', weekday: 4 });
    await exerciseService.createExercise({
      dayId: day.id,
      name: 'Squat',
      targetSets: 4,
      targetRepsMin: 6,
      targetRepsMax: 8,
    });

    const json = await backupService.exportBackup();
    store.days.clear();
    store.exercises.clear();

    await backupService.importBackup(json);
    const restoredDays = await dayService.listDays();
    expect(restoredDays).toHaveLength(1);
    expect(restoredDays[0].title).toBe('Giovedì');

    await expect(backupService.importBackup('not json')).rejects.toThrow(
      InvalidBackupError
    );
    await expect(
      backupService.importBackup(JSON.stringify({ schemaVersion: 99 }))
    ).rejects.toThrow(InvalidBackupError);
  });

  it('aggregates log entries per date for the activity heatmap', async () => {
    const day = await dayService.createDay({ title: 'Lun', subtitle: '', weekday: 1 });
    const ex1 = await exerciseService.createExercise({
      dayId: day.id, name: 'A', targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, notes: '',
    });
    const ex2 = await exerciseService.createExercise({
      dayId: day.id, name: 'B', targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, notes: '',
    });
    const sets = [{ weightKg: 20, reps: 10 }, { weightKg: 20, reps: 9 }];
    await logService.saveEntry({ exerciseId: ex1.id, variantId: null, date: '2026-12-01', sets });
    await logService.saveEntry({ exerciseId: ex2.id, variantId: null, date: '2026-12-01', sets });
    await logService.saveEntry({ exerciseId: ex1.id, variantId: null, date: '2026-11-01', sets });

    const activity = await logService.getActivitySince('2026-11-15');
    expect(activity).toEqual([{ date: '2026-12-01', exercises: 2, sets: 4 }]);
  });

  it('keeps each variant history independent, however long ago it was used', async () => {
    const day = await dayService.createDay({ title: 'Lunedì' });
    const ex = await exerciseService.createExercise({
      dayId: day.id,
      name: 'Panca piana',
      targetSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 10,
    });
    const variant = await variantService.addVariant({
      exerciseId: ex.id,
      name: 'Panca inclinata',
    });
    const set = (kg: number) => [{ weightKg: kg, reps: 8 }];

    // Variante usata una volta sola, 10 allenamenti fa
    await logService.saveEntry({
      exerciseId: ex.id,
      variantId: variant.id,
      date: '2026-10-01',
      sets: set(50),
    });
    // Poi 10 allenamenti consecutivi sull'esercizio principale
    for (let d = 2; d <= 11; d++) {
      await logService.saveEntry({
        exerciseId: ex.id,
        variantId: null,
        date: `2026-10-${String(d).padStart(2, '0')}`,
        sets: set(60 + d),
      });
    }

    // La pagina della variante mostra ancora il suo peso
    const variantHistory = await logService.getLastThreeEntries(ex.id, variant.id);
    expect(variantHistory).toHaveLength(1);
    expect(variantHistory[0].date).toBe('2026-10-01');
    expect(variantHistory[0].sets[0].weightKg).toBe(50);

    // La pagina principale mostra solo le sue ultime 3 sessioni, senza la variante
    const principal = await logService.getLastThreeEntries(ex.id, null);
    expect(principal.map((e) => e.date)).toEqual([
      '2026-10-11',
      '2026-10-10',
      '2026-10-09',
    ]);
  });
});
