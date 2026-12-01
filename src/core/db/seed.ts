import { DayService } from '../domain/dayService';
import { ExerciseService } from '../domain/exerciseService';
import { LogService } from '../domain/logService';
import { SetRecord } from '../models/entities';
import { MetaRepository } from '../repositories/interfaces';
import { getLocalIsoDate } from '../../shared/utils/date';

interface SeedExercise {
  name: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  notes: string;
  initialSets?: SetRecord[];
}

interface SeedDay {
  title: string;
  subtitle: string;
  weekday: number;
  exercises: SeedExercise[];
}

export const INITIAL_SEED_PROGRAM: SeedDay[] = [
  {
    title: 'Lunedì',
    subtitle: 'Dorso (Spessore) + Bicipiti + Richiamo Gambe',
    weekday: 1,
    exercises: [
      {
        name: 'T-Bar Row',
        targetSets: 4,
        targetRepsMin: 6,
        targetRepsMax: 8,
        notes: 'Esercizio principale. Carico pesante, rom completo.',
        initialSets: [
          { weightKg: 30, reps: 10 },
          { weightKg: 40, reps: 5 },
          { weightKg: 40, reps: 5 },
          { weightKg: 35, reps: 8 },
        ],
      },
      {
        name: 'Lat machine presa larga',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: "Gomiti in tasca, controlla l'eccentrica.",
        initialSets: [{ weightKg: 47, reps: 8 }],
      },
      {
        name: 'Pulley (triangolo)',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        notes: 'Con straps. Concentrati sullo strizzare le scapole.',
      },
      {
        name: 'Curl panca inclinata',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: 'Massimo allungamento del bicipite in basso. Su panca Scott con schiena poggiata.',
        initialSets: [
          { weightKg: 8, reps: 12 },
          { weightKg: 8, reps: 12 },
          { weightKg: 12, reps: 9 },
        ],
      },
      {
        name: 'Curl a martello',
        targetSets: 2,
        targetRepsMin: 10,
        targetRepsMax: 12,
        notes: 'Focus sul brachioradiale.',
        initialSets: [{ weightKg: 12, reps: 8 }],
      },
      {
        name: 'Leg extension (richiamo)',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: 'Movimento fluido, non a cedimento. Serve a vascolarizzare.',
      },
    ],
  },
  {
    title: 'Martedì',
    subtitle: 'Petto (Spinta) + Spalle + Tricipiti',
    weekday: 2,
    exercises: [
      {
        name: 'Panca piana (bilanciere o manubri)',
        targetSets: 4,
        targetRepsMin: 6,
        targetRepsMax: 8,
        notes: 'Focus forza. Spinta esplosiva, discesa controllata.',
        initialSets: [
          { weightKg: 52.5, reps: 10 },
          { weightKg: 55, reps: 8 },
        ],
      },
      {
        name: 'Panca inclinata (multipower)',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: 'Isola bene il petto alto in sicurezza.',
        initialSets: [
          { weightKg: 14, reps: 12 },
          { weightKg: 17.5, reps: 7 },
        ],
      },
      {
        name: 'Lento avanti (manubri o multipower)',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: 'Il carico sarà inferiore perché arrivi dal petto, è giusto così.',
      },
      {
        name: 'Croci ai cavi o pectoral machine',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: 'Massimo allungamento e contrazione di picco.',
      },
      {
        name: 'Alzate laterali ai cavi',
        targetSets: 4,
        targetRepsMin: 10,
        targetRepsMax: 15,
        notes: 'Ultima serie con stripping (drop set) per sfinire il deltoide.',
        initialSets: [{ weightKg: 7.5, reps: 12 }],
      },
      {
        name: 'Tricipiti alla corda (pushdown)',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        notes: 'Tieni i gomiti bloccati lungo i fianchi.',
        initialSets: [
          { weightKg: 29, reps: 12 },
          { weightKg: 35, reps: 10 },
          { weightKg: 37, reps: 9 },
          { weightKg: 37, reps: 8 },
        ],
      },
    ],
  },
  {
    title: 'Giovedì',
    subtitle: 'Gambe (Forza e Ipertrofia)',
    weekday: 4,
    exercises: [
      {
        name: 'Squat (bilanciere) o hack squat',
        targetSets: 4,
        targetRepsMin: 6,
        targetRepsMax: 8,
        notes: 'Esercizio fondamentale. Scendi sotto il parallelo.',
      },
      {
        name: 'Stacchi rumeni (RDL) con bilanciere',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: 'Usa le straps se la presa cede prima dei femorali.',
      },
      {
        name: 'Leg press',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        notes: 'Lavoro di volume sui quadricipiti. Piedi bassi e vicini.',
      },
      {
        name: 'Leg extension',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: 'Contrazione di 1 secondo nel punto di massima estensione.',
      },
      {
        name: 'Leg curl (sdraiato o seduto)',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        notes: 'Movimento controllato.',
      },
      {
        name: 'Calf (polpacci) in piedi o pressa',
        targetSets: 4,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: 'Pausa di 2 secondi in massimo allungamento in basso.',
      },
    ],
  },
  {
    title: 'Venerdì',
    subtitle: 'Dorso (Ampiezza) + Spalle + Braccia + Richiamo Petto',
    weekday: 5,
    exercises: [
      {
        name: 'Lat machine presa stretta (o neutra)',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: 'Con straps. Tira al petto, non alla pancia.',
        initialSets: [
          { weightKg: 41, reps: 12 },
          { weightKg: 41, reps: 10 },
          { weightKg: 47, reps: 8 },
          { weightKg: 53, reps: 8 },
        ],
      },
      {
        name: 'Row machine (chest supported)',
        targetSets: 4,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: 'Tira di gomito, tieni la schiena compatta sul pad.',
        initialSets: [
          { weightKg: 10, reps: 10 },
          { weightKg: 15, reps: 10 },
          { weightKg: 15, reps: 10 },
          { weightKg: 15, reps: 10 },
        ],
      },
      {
        name: 'Face pull ai cavi',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: 'Focus su deltoidi posteriori e trapezio medio/basso.',
        initialSets: [
          { weightKg: 10, reps: 10 },
          { weightKg: 7, reps: 15 },
        ],
      },
      {
        name: 'Pectoral machine (richiamo petto)',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: 'Non tiri a cedimento, serve per allungare il muscolo e pompare sangue.',
      },
      {
        name: 'Alzate laterali manubri',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: 'Richiamo leggero per mantenere le spalle piene.',
        initialSets: [{ weightKg: 8, reps: 10 }],
      },
      {
        name: 'French press o estensioni dietro nuca',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        notes: 'Lavoro in massimo allungamento per il capo lungo.',
        initialSets: [{ weightKg: 5, reps: 12 }],
      },
      {
        name: 'Curl ai cavi (bicipiti)',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        notes: 'Tensione continua per tutto il movimento.',
        initialSets: [
          { weightKg: 29, reps: 12 },
          { weightKg: 31, reps: 12 },
          { weightKg: 31, reps: 9 },
        ],
      },
    ],
  },
];

export async function importSeedProgram(deps: {
  dayService: DayService;
  exerciseService: ExerciseService;
  logService: LogService;
  metaRepo: MetaRepository;
}): Promise<void> {
  // Use yesterday's date for imported historical sets so "Oggi" remains ready for today's workout.
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const seedDate = getLocalIsoDate(yesterday);

  for (const seedDay of INITIAL_SEED_PROGRAM) {
    const day = await deps.dayService.createDay({
      title: seedDay.title,
      subtitle: seedDay.subtitle,
      weekday: seedDay.weekday,
    });
    for (const seedEx of seedDay.exercises) {
      const exercise = await deps.exerciseService.createExercise({
        dayId: day.id,
        name: seedEx.name,
        targetSets: seedEx.targetSets,
        targetRepsMin: seedEx.targetRepsMin,
        targetRepsMax: seedEx.targetRepsMax,
        notes: seedEx.notes,
      });
      if (seedEx.initialSets && seedEx.initialSets.length > 0) {
        await deps.logService.saveEntry({
          exerciseId: exercise.id,
          variantId: null,
          date: seedDate,
          sets: seedEx.initialSets,
        });
      }
    }
  }

  await deps.metaRepo.setSeededAt(new Date().toISOString());
}
