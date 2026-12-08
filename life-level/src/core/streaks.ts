import { addDays, dayKey } from './dates';
import type { GameState } from './types';

export interface Streak { current: number; best: number }

/** Aktuelle Serie zählt bis heute – oder bis gestern, solange der heutige Tag noch läuft. */
export function computeStreak(days: Iterable<string>, today: string = dayKey()): Streak {
  const set = new Set(days);
  let cur = 0;
  let d = set.has(today) ? today : addDays(today, -1);
  while (set.has(d)) { cur++; d = addDays(d, -1); }
  const sorted = [...set].sort();
  let best = 0, run = 0, prev = '';
  for (const k of sorted) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return { current: cur, best: Math.max(best, cur) };
}

export const STREAK_TYPES = [
  { id: 'quests', label: 'Aktive Tage', icon: '🔥', desc: 'Tage mit erreichtem Quest-Tagesziel' },
  { id: 'workout', label: 'Training', icon: '🏋️', desc: 'Tage mit Training in Folge' },
  { id: 'water', label: 'Wasserziel', icon: '💧', desc: 'Tage mit erreichtem Wasserziel' },
  { id: 'nutrition', label: 'Ernährung', icon: '🥗', desc: 'Protein- & Kalorienziel erreicht' },
] as const;
export type StreakType = (typeof STREAK_TYPES)[number]['id'];

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 365];
export const milestoneReward = (days: number) => ({ xp: Math.round(days * 10), coins: Math.round(days * 3) });

export function nutritionDay(s: GameState, day: string): boolean {
  const meals = s.meals.filter((m) => m.date === day);
  if (!meals.length) return false;
  const kcal = meals.reduce((a, m) => a + m.kcal, 0);
  const protein = meals.reduce((a, m) => a + m.protein, 0);
  return protein >= s.profile.proteinGoal && Math.abs(kcal - s.profile.kcalGoal) <= s.profile.kcalGoal * 0.1;
}

export function streakDays(s: GameState, type: StreakType): string[] {
  const frozen = s.inventory.frozenDays;
  switch (type) {
    case 'quests': return [...s.activeDays, ...frozen];
    case 'workout': return [...s.workouts.map((w) => w.date), ...frozen];
    case 'water': return Object.entries(s.health).filter(([, h]) => h.waterMl >= s.profile.waterGoalMl).map(([d]) => d);
    case 'nutrition': return [...new Set(s.meals.map((m) => m.date))].filter((d) => nutritionDay(s, d));
  }
}

export function allStreaks(s: GameState, today = dayKey()): Record<StreakType, Streak> {
  return Object.fromEntries(STREAK_TYPES.map((t) => [t.id, computeStreak(streakDays(s, t.id), today)])) as Record<StreakType, Streak>;
}
