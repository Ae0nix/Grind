import {
  BackupPayload,
  Day,
  Exercise,
  LogEntry,
  Meta,
  Variant,
} from '../models/entities';

export interface DayRepository {
  listActive(): Promise<Day[]>;
  getById(id: string): Promise<Day | null>;
  save(day: Day): Promise<void>;
  saveMany(days: Day[]): Promise<void>;
  softDelete(id: string, deletedAt: string): Promise<void>;
}

export interface ExerciseRepository {
  listActiveByDay(dayId: string): Promise<Exercise[]>;
  getById(id: string): Promise<Exercise | null>;
  save(exercise: Exercise): Promise<void>;
  saveMany(exercises: Exercise[]): Promise<void>;
  softDelete(id: string, deletedAt: string): Promise<void>;
}

export interface VariantRepository {
  listActiveByExercise(exerciseId: string): Promise<Variant[]>;
  getById(id: string): Promise<Variant | null>;
  save(variant: Variant): Promise<void>;
  softDelete(id: string, deletedAt: string): Promise<void>;
}

export interface LogRepository {
  getLastThree(exerciseId: string, variantId: string | null): Promise<LogEntry[]>;
  getByDate(
    exerciseId: string,
    variantId: string | null,
    date: string
  ): Promise<LogEntry | null>;
  getMostRecentForExercise(exerciseId: string): Promise<LogEntry | null>;
  /** Tutte le registrazioni attive con data >= fromDate (YYYY-MM-DD). */
  listActiveSince(fromDate: string): Promise<LogEntry[]>;
  save(entry: LogEntry): Promise<void>;
  softDelete(id: string, deletedAt: string): Promise<void>;
  softDeleteByVariant(variantId: string, deletedAt: string): Promise<void>;
}

export interface MetaRepository {
  getMeta(): Promise<Meta>;
  setSeededAt(seededAt: string): Promise<void>;
}

export interface BackupRepository {
  exportAll(): Promise<BackupPayload>;
  replaceAll(payload: BackupPayload): Promise<void>;
}
