// Zentrales Datenmodell von LIFE LEVEL.
// Alle Daten werden lokal gespeichert (siehe src/store). Das Modell ist versioniert,
// damit spätere Migrationen (Cloud-Sync, HealthKit) möglich sind.

export type AttributeKey = 'staerke' | 'ausdauer' | 'disziplin' | 'gesundheit' | 'intelligenz' | 'konsistenz';
export type QuestInterval = 'daily' | 'weekly' | 'monthly' | 'once';
export type Difficulty = 'leicht' | 'mittel' | 'schwer' | 'episch';
export type MuscleGroup = 'brust' | 'ruecken' | 'schultern' | 'bizeps' | 'trizeps' | 'beine' | 'bauch' | 'cardio';

/** Automatische Erfüllung einer Quest durch erfasste Daten. */
export type AutoRule =
  | { type: 'water'; ml: number }
  | { type: 'steps'; steps: number }
  | { type: 'sleep'; hours: number }
  | { type: 'protein' } // Proteinziel aus Profil
  | { type: 'calories' } // Kalorienziel ±10 %
  | { type: 'workout'; kind: 'strength' | 'cardio' | 'any' }
  | { type: 'workoutsPerWeek' } // Trainingshäufigkeit aus Profil
  | { type: 'activeDaysMonth'; days: number };

export interface Category {
  id: string;
  name: string;
  color: string;
  attribute: AttributeKey; // Standard-Attribut für neue Quests
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  xp: number;
  coins: number;
  difficulty: Difficulty;
  interval: QuestInterval;
  attributes: AttributeKey[];
  auto?: AutoRule;
  active: boolean;
  createdAt: string;
}

export interface Completion {
  id: string;
  questId: string;
  periodKey: string;
  at: string; // ISO-Zeitstempel
  xp: number;
  coins: number;
  attributeXp: Partial<Record<AttributeKey, number>>;
}

export type XpSource = 'quest' | 'workout' | 'achievement' | 'streak' | 'level';
export interface XpEvent {
  id: string;
  at: string;
  source: XpSource;
  label: string;
  xp: number;
  coins: number;
  refId?: string;
  attributeXp?: Partial<Record<AttributeKey, number>>;
}

export interface WorkoutSet { reps: number; weight: number }
export interface WorkoutExercise { exerciseId: string; name: string; muscle: MuscleGroup; sets: WorkoutSet[] }
export interface Workout {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  durationMin: number;
  exercises: WorkoutExercise[];
  note?: string;
  xp: number;
}

export interface Meal {
  id: string;
  date: string;
  name: string;
  type: 'fruehstueck' | 'mittag' | 'abend' | 'snack';
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface HealthDay {
  waterMl: number;
  steps: number;
  sleepHours: number;
  sleepQuality: number; // 0 = nicht erfasst, 1–5
  mood: number;
  stress: number;
  energy: number;
  restDay: boolean;
}

export interface WeightEntry { date: string; kg: number }

export interface Profile {
  name: string;
  age: number;
  heightCm: number;
  fitnessGoal: 'muskelaufbau' | 'abnehmen' | 'ausdauer' | 'gesundheit';
  trainingPerWeek: number;
  nutritionGoal: 'aufbau' | 'halten' | 'defizit';
  sleepGoal: number;
  stepGoal: number;
  waterGoalMl: number;
  kcalGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  targetWeightKg: number;
}

export interface Settings {
  workoutXp: number;
  workoutCoins: number;
  activeDayThreshold: number; // Anteil erledigter Tagesquests, damit ein Tag als "aktiv" zählt
  notifications: boolean;
  reminderHour: number;
  darkMode: boolean;
  haptics: boolean;
}

export interface CustomReward { id: string; title: string; cost: number; redeemed: string[] }

export interface Inventory {
  owned: string[];
  equipped: { frame: string; avatar: string; badge: string; animation: string };
  streakFreezes: number;
  frozenDays: string[];
  customRewards: CustomReward[];
}

export interface GameState {
  schemaVersion: number;
  onboarded: boolean;
  createdAt: string;
  profile: Profile;
  settings: Settings;
  categories: Category[];
  quests: Quest[];
  completions: Completion[];
  xpLog: XpEvent[];
  totalXp: number;
  coins: number;
  attributeXp: Record<AttributeKey, number>;
  activeDays: string[];
  achievements: Record<string, string>; // id -> Freischaltdatum
  streakRewards: string[];
  workouts: Workout[];
  meals: Meal[];
  health: Record<string, HealthDay>;
  weights: WeightEntry[];
  inventory: Inventory;
}

export type GameEvent =
  | { type: 'levelUp'; level: number; rank: string; rankChanged: boolean; reward: number }
  | { type: 'achievement'; id: string; title: string; icon: string; xp: number; coins: number }
  | { type: 'quest'; title: string; xp: number; coins: number }
  | { type: 'streak'; label: string; xp: number; coins: number }
  | { type: 'toast'; message: string };
