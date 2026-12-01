import { Exercise } from '../models/entities';
import { ExerciseRepository } from '../repositories/interfaces';
import { IdClock } from './dayService';

export class ExerciseService {
  constructor(
    private readonly exerciseRepo: ExerciseRepository,
    private readonly clock: IdClock
  ) {}

  async listExercises(dayId: string): Promise<Exercise[]> {
    const list = await this.exerciseRepo.listActiveByDay(dayId);
    return [...list].sort((a, b) => a.order - b.order);
  }

  async getExercise(id: string): Promise<Exercise | null> {
    const ex = await this.exerciseRepo.getById(id);
    return ex && ex.deletedAt === null ? ex : null;
  }

  async createExercise(input: {
    dayId: string;
    name: string;
    targetSets: number;
    targetRepsMin: number;
    targetRepsMax: number;
    notes?: string;
  }): Promise<Exercise> {
    const name = input.name.trim();
    if (!name) {
      throw new Error("Il nome dell'esercizio è obbligatorio.");
    }
    const existing = await this.listExercises(input.dayId);
    const maxOrder = existing.reduce((max, e) => Math.max(max, e.order), -1);
    const now = this.clock.now();
    const sets = Math.max(1, Math.round(input.targetSets));
    const repMin = Math.max(1, Math.round(input.targetRepsMin));
    const repMax = Math.max(repMin, Math.round(input.targetRepsMax));

    const exercise: Exercise = {
      id: this.clock.nextId(),
      dayId: input.dayId,
      name,
      targetSets: sets,
      targetRepsMin: repMin,
      targetRepsMax: repMax,
      notes: (input.notes ?? '').trim(),
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await this.exerciseRepo.save(exercise);
    return exercise;
  }

  async updateExercise(
    id: string,
    patch: {
      name?: string;
      targetSets?: number;
      targetRepsMin?: number;
      targetRepsMax?: number;
      notes?: string;
    }
  ): Promise<Exercise> {
    const existing = await this.exerciseRepo.getById(id);
    if (!existing || existing.deletedAt !== null) {
      throw new Error('Esercizio non trovato.');
    }
    const name =
      patch.name !== undefined ? patch.name.trim() : existing.name;
    if (!name) {
      throw new Error("Il nome dell'esercizio è obbligatorio.");
    }
    const targetSets =
      patch.targetSets !== undefined
        ? Math.max(1, Math.round(patch.targetSets))
        : existing.targetSets;
    const targetRepsMin =
      patch.targetRepsMin !== undefined
        ? Math.max(1, Math.round(patch.targetRepsMin))
        : existing.targetRepsMin;
    const targetRepsMax =
      patch.targetRepsMax !== undefined
        ? Math.max(targetRepsMin, Math.round(patch.targetRepsMax))
        : Math.max(targetRepsMin, existing.targetRepsMax);

    const updated: Exercise = {
      ...existing,
      name,
      targetSets,
      targetRepsMin,
      targetRepsMax,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      updatedAt: this.clock.now(),
    };
    await this.exerciseRepo.save(updated);
    return updated;
  }

  async reorderExercises(dayId: string, orderedIds: string[]): Promise<void> {
    const existing = await this.listExercises(dayId);
    const byId = new Map(existing.map((e) => [e.id, e]));
    const now = this.clock.now();
    const toSave: Exercise[] = [];
    orderedIds.forEach((id, index) => {
      const ex = byId.get(id);
      if (ex && ex.order !== index) {
        toSave.push({ ...ex, order: index, updatedAt: now });
      }
    });
    if (toSave.length > 0) {
      await this.exerciseRepo.saveMany(toSave);
    }
  }

  async deleteExercise(id: string): Promise<void> {
    await this.exerciseRepo.softDelete(id, this.clock.now());
  }
}
