import { BackupPayload } from '../models/entities';
import { BackupRepository } from '../repositories/interfaces';

export const CURRENT_SCHEMA_VERSION = 1;

export class InvalidBackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidBackupError';
  }
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!raw || typeof raw !== 'object') {
    throw new InvalidBackupError('Il file non contiene un oggetto JSON valido.');
  }
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.schemaVersion !== 'number' ||
    obj.schemaVersion < 1 ||
    obj.schemaVersion > CURRENT_SCHEMA_VERSION
  ) {
    throw new InvalidBackupError(
      `Versione schema non supportata: ${String(obj.schemaVersion)}`
    );
  }
  if (
    !Array.isArray(obj.days) ||
    !Array.isArray(obj.exercises) ||
    !Array.isArray(obj.variants) ||
    !Array.isArray(obj.logEntries)
  ) {
    throw new InvalidBackupError(
      'Struttura del backup incompleta (mancano days, exercises, variants o logEntries).'
    );
  }

  return obj as unknown as BackupPayload;
}

export class BackupService {
  constructor(private readonly backupRepo: BackupRepository) {}

  async exportBackup(): Promise<string> {
    const payload = await this.backupRepo.exportAll();
    return JSON.stringify(payload, null, 2);
  }

  async importBackup(jsonText: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new InvalidBackupError('Il file non è un JSON valido.');
    }
    const payload = validateBackupPayload(parsed);
    await this.backupRepo.replaceAll(payload);
  }
}
