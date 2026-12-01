import * as SQLite from 'expo-sqlite';
import { BackupService } from '../domain/backupService';
import { DayService, IdClock } from '../domain/dayService';
import { ExerciseService } from '../domain/exerciseService';
import { LogService } from '../domain/logService';
import { VariantService } from '../domain/variantService';
import { runMigrations, SqliteDriver } from '../db/migrations';
import {
  LocalSqliteBackupRepository,
  LocalSqliteDayRepository,
  LocalSqliteExerciseRepository,
  LocalSqliteLogRepository,
  LocalSqliteMetaRepository,
  LocalSqliteVariantRepository,
} from '../db/sqliteRepositories';
import { MetaRepository } from '../repositories/interfaces';
import { generateUuid } from '../../shared/utils/uuid';

export interface AppContainer {
  dayService: DayService;
  exerciseService: ExerciseService;
  variantService: VariantService;
  logService: LogService;
  backupService: BackupService;
  metaRepo: MetaRepository;
}

/**
 * Single composition root (Section 6.5).
 * To switch from local SQLite to a remote or sync repository,
 * only this factory needs to be updated.
 */
export async function createAppContainer(): Promise<AppContainer> {
  const db = await SQLite.openDatabaseAsync('scheda_palestra.db');
  const driver: SqliteDriver = db;
  await runMigrations(driver, generateUuid());

  const dayRepo = new LocalSqliteDayRepository(driver);
  const exerciseRepo = new LocalSqliteExerciseRepository(driver);
  const variantRepo = new LocalSqliteVariantRepository(driver);
  const logRepo = new LocalSqliteLogRepository(driver);
  const metaRepo = new LocalSqliteMetaRepository(driver);
  const backupRepo = new LocalSqliteBackupRepository(
    driver,
    dayRepo,
    exerciseRepo,
    variantRepo,
    logRepo,
    metaRepo
  );

  const clock: IdClock = {
    nextId: generateUuid,
    now: () => new Date().toISOString(),
  };

  return {
    dayService: new DayService(dayRepo, clock),
    exerciseService: new ExerciseService(exerciseRepo, clock),
    variantService: new VariantService(variantRepo, logRepo, clock),
    logService: new LogService(logRepo, variantRepo, clock),
    backupService: new BackupService(backupRepo),
    metaRepo,
  };
}
