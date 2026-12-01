export interface SqliteDriver {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<unknown>;
  getAllAsync<T>(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<T[]>;
  getFirstAsync<T>(
    source: string,
    ...params: (string | number | null)[]
  ): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export const LATEST_SCHEMA_VERSION = 1;

export async function runMigrations(
  db: SqliteDriver,
  deviceId: string
): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      schema_version INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      seeded_at TEXT
    );
  `);

  const metaRow = await db.getFirstAsync<{ schema_version: number }>(
    'SELECT schema_version FROM meta WHERE id = 1'
  );
  const currentVersion = metaRow?.schema_version ?? 0;

  if (currentVersion < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS days (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          subtitle TEXT NOT NULL DEFAULT '',
          weekday INTEGER,
          sort_order INTEGER NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          deleted_at TEXT
        );

        CREATE TABLE IF NOT EXISTS exercises (
          id TEXT PRIMARY KEY,
          day_id TEXT NOT NULL,
          name TEXT NOT NULL,
          target_sets INTEGER NOT NULL,
          target_reps_min INTEGER NOT NULL,
          target_reps_max INTEGER NOT NULL,
          notes TEXT NOT NULL DEFAULT '',
          sort_order INTEGER NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_exercises_day
          ON exercises(day_id, sort_order);

        CREATE TABLE IF NOT EXISTS variants (
          id TEXT PRIMARY KEY,
          exercise_id TEXT NOT NULL,
          name TEXT NOT NULL,
          notes TEXT NOT NULL DEFAULT '',
          slot INTEGER NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_variants_exercise
          ON variants(exercise_id, slot);

        CREATE TABLE IF NOT EXISTS log_entries (
          id TEXT PRIMARY KEY,
          exercise_id TEXT NOT NULL,
          variant_id TEXT,
          date TEXT NOT NULL,
          sets_json TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_log_lookup
          ON log_entries(exercise_id, variant_id, date DESC, updated_at DESC);
      `);

      await db.runAsync(
        `INSERT OR REPLACE INTO meta (id, schema_version, device_id, seeded_at)
         VALUES (1, ?, ?, NULL)`,
        1,
        deviceId
      );
    });
  }
}
