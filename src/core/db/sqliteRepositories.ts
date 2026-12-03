import {
  BackupPayload,
  Day,
  Exercise,
  LogEntry,
  Meta,
  SetRecord,
  Variant,
  VariantSlot,
} from '../models/entities';
import {
  BackupRepository,
  DayRepository,
  ExerciseRepository,
  LogRepository,
  MetaRepository,
  VariantRepository,
} from '../repositories/interfaces';
import { CURRENT_SCHEMA_VERSION } from '../domain/backupService';
import { SqliteDriver } from './migrations';

interface DayRow {
  id: string;
  title: string;
  subtitle: string;
  weekday: number | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ExerciseRow {
  id: string;
  day_id: string;
  name: string;
  target_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  notes: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface VariantRow {
  id: string;
  exercise_id: string;
  name: string;
  notes: string;
  slot: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface LogEntryRow {
  id: string;
  exercise_id: string;
  variant_id: string | null;
  date: string;
  sets_json: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

function mapDayRow(row: DayRow): Day {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    weekday: row.weekday,
    order: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapExerciseRow(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    dayId: row.day_id,
    name: row.name,
    targetSets: row.target_sets,
    targetRepsMin: row.target_reps_min,
    targetRepsMax: row.target_reps_max,
    notes: row.notes,
    order: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapVariantRow(row: VariantRow): Variant {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    name: row.name,
    notes: row.notes,
    slot: row.slot as VariantSlot,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapLogRow(row: LogEntryRow): LogEntry {
  let sets: SetRecord[] = [];
  try {
    sets = JSON.parse(row.sets_json) as SetRecord[];
  } catch {
    sets = [];
  }
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    variantId: row.variant_id,
    date: row.date,
    sets,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export class LocalSqliteDayRepository implements DayRepository {
  constructor(private readonly db: SqliteDriver) {}

  async listActive(): Promise<Day[]> {
    const rows = await this.db.getAllAsync<DayRow>(
      'SELECT * FROM days WHERE deleted_at IS NULL ORDER BY sort_order ASC'
    );
    return rows.map(mapDayRow);
  }

  async getById(id: string): Promise<Day | null> {
    const row = await this.db.getFirstAsync<DayRow>(
      'SELECT * FROM days WHERE id = ?',
      id
    );
    return row ? mapDayRow(row) : null;
  }

  async save(day: Day): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO days
       (id, title, subtitle, weekday, sort_order, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      day.id,
      day.title,
      day.subtitle,
      day.weekday,
      day.order,
      day.createdAt,
      day.updatedAt,
      day.deletedAt
    );
  }

  async saveMany(days: Day[]): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const day of days) {
        await this.save(day);
      }
    });
  }

  async softDelete(id: string, deletedAt: string): Promise<void> {
    await this.db.runAsync(
      'UPDATE days SET deleted_at = ?, updated_at = ? WHERE id = ?',
      deletedAt,
      deletedAt,
      id
    );
  }
}

export class LocalSqliteExerciseRepository implements ExerciseRepository {
  constructor(private readonly db: SqliteDriver) {}

  async listActiveByDay(dayId: string): Promise<Exercise[]> {
    const rows = await this.db.getAllAsync<ExerciseRow>(
      'SELECT * FROM exercises WHERE day_id = ? AND deleted_at IS NULL ORDER BY sort_order ASC',
      dayId
    );
    return rows.map(mapExerciseRow);
  }

  async getById(id: string): Promise<Exercise | null> {
    const row = await this.db.getFirstAsync<ExerciseRow>(
      'SELECT * FROM exercises WHERE id = ?',
      id
    );
    return row ? mapExerciseRow(row) : null;
  }

  async save(exercise: Exercise): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO exercises
       (id, day_id, name, target_sets, target_reps_min, target_reps_max, notes, sort_order, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      exercise.id,
      exercise.dayId,
      exercise.name,
      exercise.targetSets,
      exercise.targetRepsMin,
      exercise.targetRepsMax,
      exercise.notes,
      exercise.order,
      exercise.createdAt,
      exercise.updatedAt,
      exercise.deletedAt
    );
  }

  async saveMany(exercises: Exercise[]): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      for (const ex of exercises) {
        await this.save(ex);
      }
    });
  }

  async softDelete(id: string, deletedAt: string): Promise<void> {
    await this.db.runAsync(
      'UPDATE exercises SET deleted_at = ?, updated_at = ? WHERE id = ?',
      deletedAt,
      deletedAt,
      id
    );
  }
}

export class LocalSqliteVariantRepository implements VariantRepository {
  constructor(private readonly db: SqliteDriver) {}

  async listActiveByExercise(exerciseId: string): Promise<Variant[]> {
    const rows = await this.db.getAllAsync<VariantRow>(
      'SELECT * FROM variants WHERE exercise_id = ? AND deleted_at IS NULL ORDER BY slot ASC',
      exerciseId
    );
    return rows.map(mapVariantRow);
  }

  async getById(id: string): Promise<Variant | null> {
    const row = await this.db.getFirstAsync<VariantRow>(
      'SELECT * FROM variants WHERE id = ?',
      id
    );
    return row ? mapVariantRow(row) : null;
  }

  async save(variant: Variant): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO variants
       (id, exercise_id, name, notes, slot, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      variant.id,
      variant.exerciseId,
      variant.name,
      variant.notes,
      variant.slot,
      variant.createdAt,
      variant.updatedAt,
      variant.deletedAt
    );
  }

  async softDelete(id: string, deletedAt: string): Promise<void> {
    await this.db.runAsync(
      'UPDATE variants SET deleted_at = ?, updated_at = ? WHERE id = ?',
      deletedAt,
      deletedAt,
      id
    );
  }
}

export class LocalSqliteLogRepository implements LogRepository {
  constructor(private readonly db: SqliteDriver) {}

  async getLastThree(
    exerciseId: string,
    variantId: string | null
  ): Promise<LogEntry[]> {
    const rows =
      variantId === null
        ? await this.db.getAllAsync<LogEntryRow>(
            `SELECT * FROM log_entries
             WHERE exercise_id = ? AND variant_id IS NULL AND deleted_at IS NULL
             ORDER BY date DESC, updated_at DESC
             LIMIT 3`,
            exerciseId
          )
        : await this.db.getAllAsync<LogEntryRow>(
            `SELECT * FROM log_entries
             WHERE exercise_id = ? AND variant_id = ? AND deleted_at IS NULL
             ORDER BY date DESC, updated_at DESC
             LIMIT 3`,
            exerciseId,
            variantId
          );
    return rows.map(mapLogRow);
  }

  async getByDate(
    exerciseId: string,
    variantId: string | null,
    date: string
  ): Promise<LogEntry | null> {
    const row =
      variantId === null
        ? await this.db.getFirstAsync<LogEntryRow>(
            `SELECT * FROM log_entries
             WHERE exercise_id = ? AND variant_id IS NULL AND date = ? AND deleted_at IS NULL`,
            exerciseId,
            date
          )
        : await this.db.getFirstAsync<LogEntryRow>(
            `SELECT * FROM log_entries
             WHERE exercise_id = ? AND variant_id = ? AND date = ? AND deleted_at IS NULL`,
            exerciseId,
            variantId,
            date
          );
    return row ? mapLogRow(row) : null;
  }

  async getMostRecentForExercise(exerciseId: string): Promise<LogEntry | null> {
    const row = await this.db.getFirstAsync<LogEntryRow>(
      `SELECT * FROM log_entries
       WHERE exercise_id = ? AND deleted_at IS NULL
       ORDER BY date DESC, updated_at DESC
       LIMIT 1`,
      exerciseId
    );
    return row ? mapLogRow(row) : null;
  }

  async listActiveSince(fromDate: string): Promise<LogEntry[]> {
    const rows = await this.db.getAllAsync<LogEntryRow>(
      `SELECT * FROM log_entries
       WHERE date >= ? AND deleted_at IS NULL
       ORDER BY date ASC`,
      fromDate
    );
    return rows.map(mapLogRow);
  }

  async save(entry: LogEntry): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO log_entries
       (id, exercise_id, variant_id, date, sets_json, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      entry.id,
      entry.exerciseId,
      entry.variantId,
      entry.date,
      JSON.stringify(entry.sets),
      entry.createdAt,
      entry.updatedAt,
      entry.deletedAt
    );
  }

  async softDelete(id: string, deletedAt: string): Promise<void> {
    await this.db.runAsync(
      'UPDATE log_entries SET deleted_at = ?, updated_at = ? WHERE id = ?',
      deletedAt,
      deletedAt,
      id
    );
  }

  async softDeleteByVariant(
    variantId: string,
    deletedAt: string
  ): Promise<void> {
    await this.db.runAsync(
      'UPDATE log_entries SET deleted_at = ?, updated_at = ? WHERE variant_id = ? AND deleted_at IS NULL',
      deletedAt,
      deletedAt,
      variantId
    );
  }
}

export class LocalSqliteMetaRepository implements MetaRepository {
  constructor(private readonly db: SqliteDriver) {}

  async getMeta(): Promise<Meta> {
    const row = await this.db.getFirstAsync<{
      schema_version: number;
      device_id: string;
      seeded_at: string | null;
    }>('SELECT schema_version, device_id, seeded_at FROM meta WHERE id = 1');

    return {
      schemaVersion: row?.schema_version ?? CURRENT_SCHEMA_VERSION,
      deviceId: row?.device_id ?? 'unknown',
      seededAt: row?.seeded_at ?? null,
    };
  }

  async setSeededAt(seededAt: string): Promise<void> {
    await this.db.runAsync(
      'UPDATE meta SET seeded_at = ? WHERE id = 1',
      seededAt
    );
  }
}

export class LocalSqliteBackupRepository implements BackupRepository {
  constructor(
    private readonly db: SqliteDriver,
    private readonly dayRepo: LocalSqliteDayRepository,
    private readonly exerciseRepo: LocalSqliteExerciseRepository,
    private readonly variantRepo: LocalSqliteVariantRepository,
    private readonly logRepo: LocalSqliteLogRepository,
    private readonly metaRepo: LocalSqliteMetaRepository
  ) {}

  async exportAll(): Promise<BackupPayload> {
    const meta = await this.metaRepo.getMeta();
    const dayRows = await this.db.getAllAsync<DayRow>('SELECT * FROM days');
    const exRows = await this.db.getAllAsync<ExerciseRow>(
      'SELECT * FROM exercises'
    );
    const varRows = await this.db.getAllAsync<VariantRow>(
      'SELECT * FROM variants'
    );
    const logRows = await this.db.getAllAsync<LogEntryRow>(
      'SELECT * FROM log_entries'
    );

    return {
      schemaVersion: meta.schemaVersion,
      exportedAt: new Date().toISOString(),
      deviceId: meta.deviceId,
      days: dayRows.map(mapDayRow),
      exercises: exRows.map(mapExerciseRow),
      variants: varRows.map(mapVariantRow),
      logEntries: logRows.map(mapLogRow),
    };
  }

  async replaceAll(payload: BackupPayload): Promise<void> {
    await this.db.withTransactionAsync(async () => {
      await this.db.execAsync(`
        DELETE FROM log_entries;
        DELETE FROM variants;
        DELETE FROM exercises;
        DELETE FROM days;
      `);
      for (const day of payload.days) {
        await this.dayRepo.save(day);
      }
      for (const ex of payload.exercises) {
        await this.exerciseRepo.save(ex);
      }
      for (const v of payload.variants) {
        await this.variantRepo.save(v);
      }
      for (const entry of payload.logEntries) {
        await this.logRepo.save(entry);
      }
    });
  }
}
