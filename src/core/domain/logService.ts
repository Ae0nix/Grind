import { LogEntry, SetRecord, VariantSlot } from '../models/entities';
import { LogRepository, VariantRepository } from '../repositories/interfaces';
import { IdClock } from './dayService';

export interface LastUsedVariantInfo {
  variantId: string;
  variantName: string;
  slot: VariantSlot;
}

/** Riepilogo di un giorno di allenamento (usato dalla heatmap). */
export interface DayActivity {
  date: string;
  exercises: number;
  sets: number;
}

export function formatWeightKg(weightKg: number): string {
  const rounded = Math.round(weightKg * 10) / 10;
  return String(rounded).replace('.', ',');
}

/**
 * Formats sets in the compact notepad style: "30×10 · 40×5 · 40×5 · 35×8"
 */
export function formatSetsSummary(sets: SetRecord[]): string {
  return sets
    .map((s) => `${formatWeightKg(s.weightKg)}Kg×${s.reps}`)
    .join(' · ');
}

export class LogService {
  constructor(
    private readonly logRepo: LogRepository,
    private readonly variantRepo: VariantRepository,
    private readonly clock: IdClock
  ) {}

  async getLastThreeEntries(
    exerciseId: string,
    variantId: string | null
  ): Promise<LogEntry[]> {
    return this.logRepo.getLastThree(exerciseId, variantId);
  }

  /**
   * Saves or updates a log entry for (exerciseId, variantId, date).
   * Enforces uniqueness per date: if an entry already exists for that date, it is updated.
   */
  async saveEntry(input: {
    exerciseId: string;
    variantId: string | null;
    date: string;
    sets: SetRecord[];
  }): Promise<LogEntry> {
    const validSets = input.sets
      .map((s) => ({
        weightKg: Math.max(0, Math.round(s.weightKg * 2) / 2),
        reps: Math.round(s.reps),
      }))
      .filter((s) => s.reps > 0);

    if (validSets.length === 0) {
      throw new Error('Inserisci almeno una serie con ripetizioni > 0.');
    }

    const existing = await this.logRepo.getByDate(
      input.exerciseId,
      input.variantId,
      input.date
    );
    const now = this.clock.now();

    const entry: LogEntry = existing
      ? {
          ...existing,
          sets: validSets,
          updatedAt: now,
        }
      : {
          id: this.clock.nextId(),
          exerciseId: input.exerciseId,
          variantId: input.variantId,
          date: input.date,
          sets: validSets,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        };

    await this.logRepo.save(entry);
    return entry;
  }

  /**
   * Aggrega le registrazioni per data: un giorno con almeno una
   * registrazione conta come giorno di allenamento.
   */
  async getActivitySince(fromDate: string): Promise<DayActivity[]> {
    const entries = await this.logRepo.listActiveSince(fromDate);
    const byDate = new Map<string, { exerciseIds: Set<string>; sets: number }>();
    for (const e of entries) {
      const acc = byDate.get(e.date) ?? { exerciseIds: new Set<string>(), sets: 0 };
      acc.exerciseIds.add(e.exerciseId);
      acc.sets += e.sets.length;
      byDate.set(e.date, acc);
    }
    return [...byDate.entries()].map(([date, a]) => ({
      date,
      exercises: a.exerciseIds.size,
      sets: a.sets,
    }));
  }

  async deleteEntry(entryId: string): Promise<void> {
    await this.logRepo.softDelete(entryId, this.clock.now());
  }

  /**
   * Returns the last used variant for an exercise, or null if the principal
   * exercise was used most recently (or if there are no entries).
   * Ties on the same date are broken by updatedAt descending (F-19).
   */
  async getLastUsedVariant(
    exerciseId: string
  ): Promise<LastUsedVariantInfo | null> {
    const mostRecent = await this.logRepo.getMostRecentForExercise(exerciseId);
    if (!mostRecent || mostRecent.variantId === null) {
      return null;
    }
    const variant = await this.variantRepo.getById(mostRecent.variantId);
    if (!variant || variant.deletedAt !== null) {
      return null;
    }
    return {
      variantId: variant.id,
      variantName: variant.name,
      slot: variant.slot,
    };
  }
}
