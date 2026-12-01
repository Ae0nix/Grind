import { Variant, VariantSlot } from '../models/entities';
import { LogRepository, VariantRepository } from '../repositories/interfaces';
import { IdClock } from './dayService';

export const MAX_VARIANTS_PER_EXERCISE = 3;

export class VariantLimitError extends Error {
  constructor() {
    super('Massimo 3 varianti per esercizio.');
    this.name = 'VariantLimitError';
  }
}

export class VariantService {
  constructor(
    private readonly variantRepo: VariantRepository,
    private readonly logRepo: LogRepository,
    private readonly clock: IdClock
  ) {}

  async listVariants(exerciseId: string): Promise<Variant[]> {
    const list = await this.variantRepo.listActiveByExercise(exerciseId);
    return [...list].sort((a, b) => a.slot - b.slot);
  }

  async addVariant(input: {
    exerciseId: string;
    name: string;
    notes?: string;
  }): Promise<Variant> {
    const name = input.name.trim();
    if (!name) {
      throw new Error('Il nome della variante è obbligatorio.');
    }
    const existing = await this.listVariants(input.exerciseId);
    if (existing.length >= MAX_VARIANTS_PER_EXERCISE) {
      throw new VariantLimitError();
    }

    const usedSlots = new Set(existing.map((v) => v.slot));
    const availableSlot = ([1, 2, 3] as VariantSlot[]).find(
      (s) => !usedSlots.has(s)
    );
    if (!availableSlot) {
      throw new VariantLimitError();
    }

    const now = this.clock.now();
    const variant: Variant = {
      id: this.clock.nextId(),
      exerciseId: input.exerciseId,
      name,
      notes: (input.notes ?? '').trim(),
      slot: availableSlot,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await this.variantRepo.save(variant);
    return variant;
  }

  async updateVariant(
    id: string,
    patch: { name?: string; notes?: string }
  ): Promise<Variant> {
    const existing = await this.variantRepo.getById(id);
    if (!existing || existing.deletedAt !== null) {
      throw new Error('Variante non trovata.');
    }
    const name =
      patch.name !== undefined ? patch.name.trim() : existing.name;
    if (!name) {
      throw new Error('Il nome della variante è obbligatorio.');
    }
    const updated: Variant = {
      ...existing,
      name,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      updatedAt: this.clock.now(),
    };
    await this.variantRepo.save(updated);
    return updated;
  }

  /**
   * Soft-deletes a variant and cascades soft-delete to its log history (F-20).
   */
  async deleteVariant(id: string): Promise<void> {
    const now = this.clock.now();
    await this.logRepo.softDeleteByVariant(id, now);
    await this.variantRepo.softDelete(id, now);
  }
}
