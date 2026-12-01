export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

/**
 * Giorno della scheda (es. "Lunedì – Dorso + Bicipiti").
 * weekday: 1 (Lunedì) .. 7 (Domenica), oppure null se non associato.
 */
export interface Day extends BaseEntity {
  title: string;
  subtitle: string;
  weekday: number | null;
  order: number;
}

export interface Exercise extends BaseEntity {
  dayId: string;
  name: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  notes: string;
  order: number;
}

export type VariantSlot = 1 | 2 | 3;

export interface Variant extends BaseEntity {
  exerciseId: string;
  name: string;
  notes: string;
  slot: VariantSlot;
}

export interface SetRecord {
  weightKg: number;
  reps: number;
}

export interface LogEntry extends BaseEntity {
  exerciseId: string;
  variantId: string | null;
  /** Data locale in formato ISO YYYY-MM-DD */
  date: string;
  sets: SetRecord[];
}

export interface Meta {
  schemaVersion: number;
  deviceId: string;
  seededAt: string | null;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  deviceId: string;
  days: Day[];
  exercises: Exercise[];
  variants: Variant[];
  logEntries: LogEntry[];
}

export type ThemePreference = 'system' | 'light' | 'dark';
