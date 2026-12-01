import { Day } from '../models/entities';
import { DayRepository } from '../repositories/interfaces';

export interface IdClock {
  nextId: () => string;
  now: () => string;
}

export class DayService {
  constructor(
    private readonly dayRepo: DayRepository,
    private readonly clock: IdClock
  ) {}

  async listDays(): Promise<Day[]> {
    const days = await this.dayRepo.listActive();
    return [...days].sort((a, b) => a.order - b.order);
  }

  async createDay(input: {
    title: string;
    subtitle?: string;
    weekday?: number | null;
  }): Promise<Day> {
    const title = input.title.trim();
    if (!title) {
      throw new Error('Il titolo del giorno è obbligatorio.');
    }
    const existing = await this.listDays();
    const maxOrder = existing.reduce((max, d) => Math.max(max, d.order), -1);
    const now = this.clock.now();
    const day: Day = {
      id: this.clock.nextId(),
      title,
      subtitle: (input.subtitle ?? '').trim(),
      weekday: input.weekday ?? null,
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    await this.dayRepo.save(day);
    return day;
  }

  async updateDay(
    id: string,
    patch: { title?: string; subtitle?: string; weekday?: number | null }
  ): Promise<Day> {
    const existing = await this.dayRepo.getById(id);
    if (!existing || existing.deletedAt !== null) {
      throw new Error('Giorno non trovato.');
    }
    const nextTitle =
      patch.title !== undefined ? patch.title.trim() : existing.title;
    if (!nextTitle) {
      throw new Error('Il titolo del giorno è obbligatorio.');
    }
    const updated: Day = {
      ...existing,
      title: nextTitle,
      subtitle:
        patch.subtitle !== undefined ? patch.subtitle.trim() : existing.subtitle,
      weekday:
        patch.weekday !== undefined ? patch.weekday : existing.weekday,
      updatedAt: this.clock.now(),
    };
    await this.dayRepo.save(updated);
    return updated;
  }

  async reorderDays(orderedIds: string[]): Promise<void> {
    const existing = await this.listDays();
    const byId = new Map(existing.map((d) => [d.id, d]));
    const now = this.clock.now();
    const toSave: Day[] = [];
    orderedIds.forEach((id, index) => {
      const day = byId.get(id);
      if (day && day.order !== index) {
        toSave.push({ ...day, order: index, updatedAt: now });
      }
    });
    if (toSave.length > 0) {
      await this.dayRepo.saveMany(toSave);
    }
  }

  async deleteDay(id: string): Promise<void> {
    await this.dayRepo.softDelete(id, this.clock.now());
  }
}
