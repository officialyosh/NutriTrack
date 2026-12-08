import type { Category, GameState, MuscleGroup, Quest, QuestInterval, Difficulty, AttributeKey, AutoRule } from './types';

export const SCHEMA_VERSION = 1;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'gesundheit', name: 'Gesundheit', color: '#4ADE80', attribute: 'gesundheit' },
  { id: 'fitness', name: 'Fitness', color: '#F43F5E', attribute: 'staerke' },
  { id: 'ernaehrung', name: 'Ernährung', color: '#F59E0B', attribute: 'gesundheit' },
  { id: 'disziplin', name: 'Disziplin', color: '#8B5CF6', attribute: 'disziplin' },
  { id: 'wissen', name: 'Wissen', color: '#22D3EE', attribute: 'intelligenz' },
];

type QSeed = [string, string, string, number, number, Difficulty, QuestInterval, AttributeKey[], AutoRule?];
const SEED: QSeed[] = [
  // Täglich – Gesundheit
  ['q_water', '2 Liter Wasser trinken', 'Trinke über den Tag verteilt 2 Liter Wasser.', 10, 2, 'leicht', 'daily', ['gesundheit'], { type: 'water', ml: 2000 }],
  ['q_sleep', '8 Stunden schlafen', 'Erreiche dein Schlafziel von 8 Stunden.', 25, 5, 'mittel', 'daily', ['gesundheit'], { type: 'sleep', hours: 8 }],
  ['q_steps8', '8.000 Schritte', 'Erreiche heute 8.000 Schritte.', 20, 4, 'mittel', 'daily', ['ausdauer', 'gesundheit'], { type: 'steps', steps: 8000 }],
  ['q_walk', '10 Minuten spazieren', 'Geh mindestens 10 Minuten an die frische Luft.', 10, 2, 'leicht', 'daily', ['ausdauer']],
  ['q_veggies', 'Obst und Gemüse essen', 'Mindestens 3 Portionen Obst oder Gemüse.', 10, 2, 'leicht', 'daily', ['gesundheit']],
  // Täglich – Fitness
  ['q_gym', 'Krafttraining absolvieren', 'Logge ein Krafttraining im Fitnessbereich.', 50, 10, 'schwer', 'daily', ['staerke'], { type: 'workout', kind: 'strength' }],
  ['q_pushups', '50 Liegestütze', 'Über den Tag verteilt 50 saubere Liegestütze.', 20, 4, 'mittel', 'daily', ['staerke']],
  ['q_steps10', '10.000 Schritte', 'Erreiche heute 10.000 Schritte.', 25, 5, 'schwer', 'daily', ['ausdauer'], { type: 'steps', steps: 10000 }],
  ['q_cardio', 'Cardio absolvieren', 'Logge eine Cardio-Einheit.', 30, 6, 'mittel', 'daily', ['ausdauer'], { type: 'workout', kind: 'cardio' }],
  ['q_mobility', 'Mobility-Training', '10 Minuten Dehnen oder Mobility.', 15, 3, 'leicht', 'daily', ['gesundheit', 'ausdauer']],
  // Täglich – Ernährung
  ['q_protein', 'Proteinziel erreichen', 'Erreiche dein tägliches Proteinziel.', 30, 6, 'mittel', 'daily', ['staerke', 'gesundheit'], { type: 'protein' }],
  ['q_kcal', 'Kalorienziel einhalten', 'Bleibe innerhalb ±10 % deines Kalorienziels.', 30, 6, 'mittel', 'daily', ['gesundheit', 'disziplin'], { type: 'calories' }],
  ['q_balanced', 'Ausgewogen essen', 'Keine Fast-Food-Mahlzeit, viel Eiweiß und Gemüse.', 15, 3, 'leicht', 'daily', ['gesundheit']],
  // Täglich – Disziplin / Wissen
  ['q_wake', 'Pünktlich aufstehen', 'Steh zur geplanten Zeit auf – ohne Snooze.', 15, 3, 'mittel', 'daily', ['disziplin']],
  ['q_learn', '30 Minuten lernen', 'Konzentriertes Lernen ohne Ablenkung.', 15, 3, 'mittel', 'daily', ['intelligenz']],
  ['q_read', '30 Minuten lesen', 'Lies ein Buch oder einen Fachartikel.', 15, 3, 'leicht', 'daily', ['intelligenz']],
  ['q_nophone', '30 Minuten ohne Handy', 'Eine halbe Stunde bewusst offline.', 10, 2, 'leicht', 'daily', ['disziplin']],
  ['q_room', 'Zimmer aufräumen', 'Ordnung schaffen – außen wie innen.', 10, 2, 'leicht', 'daily', ['disziplin']],
  ['q_plan', 'Tagesplanung erledigen', 'Plane deine 3 wichtigsten Aufgaben.', 10, 2, 'leicht', 'daily', ['disziplin']],
  // Wöchentlich
  ['q_week_train', 'Eine Woche konsequent trainiert', 'Erreiche deine geplante Trainingshäufigkeit in dieser Woche.', 100, 30, 'schwer', 'weekly', ['staerke', 'konsistenz'], { type: 'workoutsPerWeek' }],
  ['q_week_meal', 'Meal Prep', 'Bereite Mahlzeiten für mehrere Tage vor.', 40, 10, 'mittel', 'weekly', ['gesundheit', 'disziplin']],
  ['q_week_review', 'Wochenrückblick', 'Reflektiere deine Woche und setze Ziele.', 30, 8, 'leicht', 'weekly', ['disziplin', 'intelligenz']],
  // Monatlich
  ['q_month_20', '20 aktive Tage', 'Sei in diesem Monat an 20 Tagen aktiv.', 300, 100, 'episch', 'monthly', ['konsistenz', 'disziplin'], { type: 'activeDaysMonth', days: 20 }],
  ['q_month_book', 'Ein Buch beenden', 'Lies in diesem Monat ein komplettes Buch.', 150, 50, 'schwer', 'monthly', ['intelligenz']],
];

const CAT_BY_ID: Record<string, string> = {
  q_water: 'gesundheit', q_sleep: 'gesundheit', q_steps8: 'gesundheit', q_walk: 'gesundheit', q_veggies: 'gesundheit',
  q_gym: 'fitness', q_pushups: 'fitness', q_steps10: 'fitness', q_cardio: 'fitness', q_mobility: 'fitness', q_week_train: 'fitness',
  q_protein: 'ernaehrung', q_kcal: 'ernaehrung', q_balanced: 'ernaehrung', q_week_meal: 'ernaehrung',
  q_learn: 'wissen', q_read: 'wissen', q_month_book: 'wissen',
};

// Standardmäßig aktiv: ein ausgewogenes Starter-Set, der Rest kann im Quest-Tab aktiviert werden.
const ACTIVE = new Set(['q_water', 'q_sleep', 'q_steps8', 'q_gym', 'q_protein', 'q_read', 'q_wake', 'q_plan', 'q_walk', 'q_week_train', 'q_week_review', 'q_month_20']);

export function defaultQuests(now: string): Quest[] {
  return SEED.map(([id, title, description, xp, coins, difficulty, interval, attributes, auto]) => ({
    id, title, description, xp, coins, difficulty, interval, attributes, auto,
    categoryId: CAT_BY_ID[id] ?? 'disziplin',
    active: ACTIVE.has(id),
    createdAt: now,
  }));
}

export function initialState(now = new Date()): GameState {
  const iso = now.toISOString();
  return {
    schemaVersion: SCHEMA_VERSION,
    onboarded: false,
    createdAt: iso,
    profile: {
      name: '', age: 25, heightCm: 180, fitnessGoal: 'muskelaufbau', trainingPerWeek: 3, nutritionGoal: 'aufbau',
      sleepGoal: 8, stepGoal: 8000, waterGoalMl: 2500, kcalGoal: 2600, proteinGoal: 160, carbsGoal: 300, fatGoal: 80, targetWeightKg: 80,
    },
    settings: { workoutXp: 50, workoutCoins: 10, activeDayThreshold: 0.5, notifications: false, reminderHour: 19, darkMode: true, haptics: true },
    categories: DEFAULT_CATEGORIES,
    quests: defaultQuests(iso),
    completions: [],
    xpLog: [],
    totalXp: 0,
    coins: 0,
    attributeXp: { staerke: 0, ausdauer: 0, disziplin: 0, gesundheit: 0, intelligenz: 0, konsistenz: 0 },
    activeDays: [],
    achievements: {},
    streakRewards: [],
    workouts: [],
    meals: [],
    health: {},
    weights: [],
    inventory: {
      owned: ['frame_basic', 'avatar_rookie', 'badge_none', 'anim_classic'],
      equipped: { frame: 'frame_basic', avatar: 'avatar_rookie', badge: 'badge_none', animation: 'anim_classic' },
      streakFreezes: 0, frozenDays: [], customRewards: [],
    },
  };
}

export const MUSCLES: { key: MuscleGroup; name: string }[] = [
  { key: 'brust', name: 'Brust' }, { key: 'ruecken', name: 'Rücken' }, { key: 'schultern', name: 'Schultern' },
  { key: 'bizeps', name: 'Bizeps' }, { key: 'trizeps', name: 'Trizeps' }, { key: 'beine', name: 'Beine' },
  { key: 'bauch', name: 'Bauch' }, { key: 'cardio', name: 'Cardio' },
];

export interface Exercise { id: string; name: string; muscle: MuscleGroup; bodyweight?: boolean }
const EX: [MuscleGroup, string[]][] = [
  ['brust', ['Bankdrücken', 'Schrägbankdrücken', 'Kurzhantel-Flys', 'Dips (Brust)', 'Liegestütze', 'Kabelzug-Crossover']],
  ['ruecken', ['Klimmzüge', 'Langhantelrudern', 'Latzug', 'Kreuzheben', 'Kabelrudern', 'Kurzhantelrudern']],
  ['schultern', ['Schulterdrücken', 'Seitheben', 'Face Pulls', 'Arnold Press', 'Frontheben']],
  ['bizeps', ['Langhantel-Curls', 'Hammer Curls', 'Konzentrationscurls', 'SZ-Curls']],
  ['trizeps', ['Trizepsdrücken am Kabel', 'French Press', 'Dips', 'Enges Bankdrücken']],
  ['beine', ['Kniebeugen', 'Beinpresse', 'Rumänisches Kreuzheben', 'Ausfallschritte', 'Beinstrecker', 'Beinbeuger', 'Wadenheben']],
  ['bauch', ['Plank', 'Crunches', 'Beinheben hängend', 'Russian Twists', 'Ab Wheel']],
  ['cardio', ['Laufen', 'Radfahren', 'Rudergerät', 'Crosstrainer', 'Seilspringen', 'Schwimmen', 'HIIT']],
];
const BW = new Set(['Liegestütze', 'Klimmzüge', 'Dips', 'Dips (Brust)', 'Plank', 'Crunches', 'Beinheben hängend', 'Russian Twists', 'Ab Wheel']);
export const EXERCISES: Exercise[] = EX.flatMap(([muscle, names]) =>
  names.map((name) => ({ id: `${muscle}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`, name, muscle, bodyweight: BW.has(name) })),
);

export const DIFFICULTY: Record<Difficulty, { label: string; color: string }> = {
  leicht: { label: 'Leicht', color: '#4ADE80' },
  mittel: { label: 'Mittel', color: '#22D3EE' },
  schwer: { label: 'Schwer', color: '#8B5CF6' },
  episch: { label: 'Episch', color: '#F59E0B' },
};
export const INTERVAL_LABEL: Record<QuestInterval, string> = { daily: 'Täglich', weekly: 'Wöchentlich', monthly: 'Monatlich', once: 'Einmalig' };
