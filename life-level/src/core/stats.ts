// Statistik-Aggregationen. Alle Werte werden ausschließlich aus gespeicherten Daten berechnet.
import { addDays, dayKey, lastNDays, monthShort, parseDay, weekdayShort } from './dates';
import { healthOf, nutritionTotals } from './engine';
import type { GameState } from './types';

export type Range = 'tag' | 'woche' | 'monat' | 'jahr';
export interface Bucket { label: string; from: string; to: string; hour?: number }

export function buckets(range: Range, today = dayKey()): Bucket[] {
  if (range === 'tag') return Array.from({ length: 24 }, (_, h) => ({ label: h % 6 === 0 ? `${h}h` : '', from: today, to: today, hour: h }));
  if (range === 'woche') return lastNDays(7, today).map((d) => ({ label: weekdayShort(d), from: d, to: d }));
  if (range === 'monat') return lastNDays(30, today).map((d, i) => ({ label: i % 5 === 4 ? String(parseDay(d).getDate()) : '', from: d, to: d }));
  const t = parseDay(today);
  return Array.from({ length: 12 }, (_, i) => {
    const m = new Date(t.getFullYear(), t.getMonth() - 11 + i, 1);
    const end = new Date(m.getFullYear(), m.getMonth() + 1, 0);
    return { label: monthShort(m.getMonth()), from: dayKey(m), to: dayKey(end) };
  });
}

export function rangeBounds(range: Range, today = dayKey()) {
  const b = buckets(range, today);
  return { from: b[0].from, to: b[b.length - 1].to };
}

const inB = (b: Bucket, iso: string) => {
  const d = dayKey(new Date(iso));
  if (d < b.from || d > b.to) return false;
  return b.hour === undefined || new Date(iso).getHours() === b.hour;
};

export function xpSeries(s: GameState, range: Range, today = dayKey()) {
  return buckets(range, today).map((b) => ({ label: b.label, value: s.xpLog.filter((e) => inB(b, e.at)).reduce((a, e) => a + e.xp, 0) }));
}

function daysIn(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function summary(s: GameState, range: Range, today = dayKey()) {
  const { from, to } = rangeBounds(range, today);
  const days = daysIn(from, to > today ? today : to);
  const inRange = (d: string) => d >= from && d <= to;
  const workouts = s.workouts.filter((w) => inRange(w.date));
  const health = days.map((d) => healthOf(s, d));
  const sleep = health.filter((h) => h.sleepHours > 0).map((h) => h.sleepHours);
  const steps = health.filter((h) => h.steps > 0).map((h) => h.steps);
  const mealDays = days.filter((d) => s.meals.some((m) => m.date === d));
  const nut = mealDays.map((d) => nutritionTotals(s, d));
  return {
    xp: s.xpLog.filter((e) => inRange(dayKey(new Date(e.at)))).reduce((a, e) => a + e.xp, 0),
    quests: s.completions.filter((c) => inRange(dayKey(new Date(c.at)))).length,
    workouts: workouts.length,
    trainingHours: workouts.reduce((a, w) => a + w.durationMin, 0) / 60,
    avgSleep: avg(sleep),
    avgSteps: avg(steps),
    avgKcal: avg(nut.map((n) => n.kcal)),
    avgProtein: avg(nut.map((n) => n.protein)),
    trackedNutritionDays: mealDays.length,
    activeDays: s.activeDays.filter(inRange).length,
  };
}

export function seriesFor(s: GameState, range: Range, metric: 'sleep' | 'steps' | 'kcal' | 'workoutMin', today = dayKey()) {
  return buckets(range === 'tag' ? 'woche' : range, today).map((b) => {
    const days = daysIn(b.from, b.to > today ? today : b.to);
    const vals = days.map((d) => {
      if (metric === 'sleep') return healthOf(s, d).sleepHours;
      if (metric === 'steps') return healthOf(s, d).steps;
      if (metric === 'kcal') return nutritionTotals(s, d).kcal;
      return s.workouts.filter((w) => w.date === d).reduce((a, w) => a + w.durationMin, 0);
    });
    const nonZero = vals.filter((v) => v > 0);
    return { label: b.label, value: metric === 'workoutMin' ? vals.reduce((a, v) => a + v, 0) : avg(nonZero) };
  });
}

/** Epley-Formel für geschätztes 1RM. */
export const oneRm = (weight: number, reps: number) => (reps <= 1 ? weight : weight * (1 + reps / 30));

export function personalRecords(s: GameState) {
  const prs = new Map<string, { name: string; weight: number; reps: number; e1rm: number; date: string }>();
  for (const w of s.workouts) for (const ex of w.exercises) for (const set of ex.sets) {
    const e = oneRm(set.weight, set.reps);
    const cur = prs.get(ex.exerciseId);
    const better = ex.muscle === 'cardio' ? false : !cur || set.weight > cur.weight || (set.weight === cur.weight && set.reps > cur.reps);
    if (better && set.reps > 0) prs.set(ex.exerciseId, { name: ex.name, weight: set.weight, reps: set.reps, e1rm: e, date: w.date });
  }
  return [...prs.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.e1rm - a.e1rm);
}

export function strengthHistory(s: GameState, exerciseId: string) {
  return s.workouts
    .map((w) => {
      const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
      return sets.length ? { date: w.date, value: Math.max(...sets.map((x) => oneRm(x.weight, x.reps))) } : null;
    })
    .filter((x): x is { date: string; value: number } => !!x);
}

export function attributeStats(s: GameState) {
  const out: Record<string, { quests: number; sources: Record<string, number> }> = {};
  for (const e of s.xpLog) for (const [k, v] of Object.entries(e.attributeXp ?? {})) {
    out[k] ??= { quests: 0, sources: {} };
    out[k].quests++;
    out[k].sources[e.label] = (out[k].sources[e.label] ?? 0) + (v ?? 0);
  }
  return out;
}
