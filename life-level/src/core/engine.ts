// Die Spiel-Engine: reine Funktionen (state, now) -> { state, events }.
// Keine UI- oder Speicherabhängigkeiten – dadurch vollständig testbar (siehe engine.test.ts).
import { ACHIEVEMENTS } from './achievements';
import { dayKey, isoWeek, monthKey, weekStart, addDays } from './dates';
import { levelFromXp, levelReward, rankForLevel } from './leveling';
import { shopItem } from './shop';
import { STREAK_MILESTONES, STREAK_TYPES, allStreaks, milestoneReward } from './streaks';
import type {
  AttributeKey, Completion, GameEvent, GameState, HealthDay, Meal, Quest, QuestInterval, Workout, XpEvent, XpSource,
} from './types';

export interface Result { state: GameState; events: GameEvent[] }

let counter = 0;
export const uid = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function periodKey(interval: QuestInterval, day: string): string {
  switch (interval) {
    case 'daily': return day;
    case 'weekly': { const w = isoWeek(day); return `W${w.year}-${String(w.week).padStart(2, '0')}`; }
    case 'monthly': return `M${monthKey(day)}`;
    case 'once': return 'once';
  }
}

export function isCompleted(s: GameState, quest: Quest, day: string): boolean {
  const pk = periodKey(quest.interval, day);
  return s.completions.some((c) => c.questId === quest.id && c.periodKey === pk);
}

export const emptyHealth = (): HealthDay => ({ waterMl: 0, steps: 0, sleepHours: 0, sleepQuality: 0, mood: 0, stress: 0, energy: 0, restDay: false });
export const healthOf = (s: GameState, day: string): HealthDay => ({ ...emptyHealth(), ...s.health[day] });

export function nutritionTotals(s: GameState, day: string) {
  return s.meals.filter((m) => m.date === day).reduce(
    (a, m) => ({ kcal: a.kcal + m.kcal, protein: a.protein + m.protein, carbs: a.carbs + m.carbs, fat: a.fat + m.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

const CARDIO_NAMES = /laufen|rad|ruder|crosstrainer|seil|schwimm|hiit|cardio/i;
export const isCardio = (w: Workout) => w.exercises.length > 0 && w.exercises.every((e) => e.muscle === 'cardio' || CARDIO_NAMES.test(e.name));
export const isStrength = (w: Workout) => w.exercises.some((e) => e.muscle !== 'cardio');

/** Fortschritt einer automatischen Quest: [aktuell, Ziel, Einheit] oder null bei manuellen Quests. */
export function autoProgress(s: GameState, q: Quest, day: string): [number, number, string] | null {
  const a = q.auto;
  if (!a) return null;
  const h = healthOf(s, day);
  switch (a.type) {
    case 'water': return [h.waterMl, a.ml, 'ml'];
    case 'steps': return [h.steps, a.steps, 'Schritte'];
    case 'sleep': return [h.sleepHours, a.hours, 'h'];
    case 'protein': return [nutritionTotals(s, day).protein, s.profile.proteinGoal, 'g'];
    case 'calories': {
      const k = nutritionTotals(s, day).kcal;
      const ok = k > 0 && Math.abs(k - s.profile.kcalGoal) <= s.profile.kcalGoal * 0.1;
      return [ok ? 1 : 0, 1, k ? `${Math.round(k)} kcal` : 'kcal'];
    }
    case 'workout': {
      const ws = s.workouts.filter((w) => w.date === day);
      const hit = ws.some((w) => (a.kind === 'any' ? true : a.kind === 'cardio' ? isCardio(w) : isStrength(w)));
      return [hit ? 1 : 0, 1, 'Training'];
    }
    case 'workoutsPerWeek': {
      const ws = weekStart(day);
      const days = new Set(s.workouts.filter((w) => w.date >= ws && w.date <= addDays(ws, 6)).map((w) => w.date));
      return [days.size, s.profile.trainingPerWeek, 'Trainingstage'];
    }
    case 'activeDaysMonth': {
      const m = monthKey(day);
      return [s.activeDays.filter((d) => d.startsWith(m)).length, a.days, 'aktive Tage'];
    }
  }
}

// ---------- XP-Buchungen ----------

interface Grant { xp: number; coins: number; source: XpSource; label: string; refId?: string; attributeXp?: Partial<Record<AttributeKey, number>> }

function grant(s: GameState, g: Grant, now: Date): GameState {
  const attributeXp = { ...s.attributeXp };
  for (const [k, v] of Object.entries(g.attributeXp ?? {})) attributeXp[k as AttributeKey] += v ?? 0;
  const ev: XpEvent = { id: uid(), at: now.toISOString(), source: g.source, label: g.label, xp: g.xp, coins: g.coins, refId: g.refId, attributeXp: g.attributeXp };
  return { ...s, totalXp: s.totalXp + g.xp, coins: s.coins + g.coins, attributeXp, xpLog: [...s.xpLog, ev] };
}

/** Macht alle Buchungen mit dieser refId rückgängig (z. B. bei Undo oder gelöschtem Training). */
function revoke(s: GameState, refId: string): GameState {
  const hit = s.xpLog.filter((e) => e.refId === refId);
  if (!hit.length) return s;
  const attributeXp = { ...s.attributeXp };
  let xp = 0, coins = 0;
  for (const e of hit) {
    xp += e.xp; coins += e.coins;
    for (const [k, v] of Object.entries(e.attributeXp ?? {})) attributeXp[k as AttributeKey] = Math.max(0, attributeXp[k as AttributeKey] - (v ?? 0));
  }
  return { ...s, totalXp: Math.max(0, s.totalXp - xp), coins: Math.max(0, s.coins - coins), attributeXp, xpLog: s.xpLog.filter((e) => e.refId !== refId) };
}

function questAttributeXp(q: Quest): Partial<Record<AttributeKey, number>> {
  const out: Partial<Record<AttributeKey, number>> = {};
  const attrs = q.attributes.length ? q.attributes : ['disziplin' as AttributeKey];
  const share = Math.max(1, Math.round(q.xp / attrs.length));
  for (const a of attrs) out[a] = (out[a] ?? 0) + share;
  out.konsistenz = (out.konsistenz ?? 0) + 5;
  return out;
}

function addCompletion(s: GameState, q: Quest, day: string, now: Date): { state: GameState; event: GameEvent } | null {
  const pk = periodKey(q.interval, day);
  // Schutz gegen doppelte XP: pro Quest und Zeitraum höchstens eine Erledigung.
  if (s.completions.some((c) => c.questId === q.id && c.periodKey === pk)) return null;
  const attributeXp = questAttributeXp(q);
  const c: Completion = { id: uid(), questId: q.id, periodKey: pk, at: now.toISOString(), xp: q.xp, coins: q.coins, attributeXp };
  let next: GameState = { ...s, completions: [...s.completions, c] };
  next = grant(next, { xp: q.xp, coins: q.coins, source: 'quest', label: q.title, refId: c.id, attributeXp }, now);
  return { state: next, event: { type: 'quest', title: q.title, xp: q.xp, coins: q.coins } };
}

// ---------- Nachverarbeitung ----------

function syncAutoQuests(s: GameState, day: string, now: Date, events: GameEvent[]): GameState {
  let next = s;
  for (const q of next.quests) {
    if (!q.active || !q.auto) continue;
    const p = autoProgress(next, q, day);
    if (!p) continue;
    const done = p[0] >= p[1];
    const pk = periodKey(q.interval, day);
    const existing = next.completions.find((c) => c.questId === q.id && c.periodKey === pk);
    if (done && !existing) {
      const r = addCompletion(next, q, day, now);
      if (r) { next = r.state; events.push(r.event); }
    } else if (!done && existing) {
      // Daten wurden korrigiert (z. B. Mahlzeit gelöscht) → automatische Quest wieder öffnen.
      next = revoke({ ...next, completions: next.completions.filter((c) => c.id !== existing.id) }, existing.id);
    }
  }
  return next;
}

export function dailyProgress(s: GameState, day: string) {
  const daily = s.quests.filter((q) => q.active && q.interval === 'daily');
  const done = daily.filter((q) => isCompleted(s, q, day)).length;
  return { done, total: daily.length, ratio: daily.length ? done / daily.length : 0 };
}

function syncActiveDay(s: GameState, day: string, now: Date, events: GameEvent[]): GameState {
  const { ratio, total } = dailyProgress(s, day);
  const active = total > 0 && ratio >= s.settings.activeDayThreshold;
  const has = s.activeDays.includes(day);
  const ref = `active:${day}`;
  if (active && !has) {
    events.push({ type: 'toast', message: 'Aktiver Tag erreicht! +25 KONSISTENZ' });
    return grant({ ...s, activeDays: [...s.activeDays, day] }, { xp: 25, coins: 5, source: 'streak', label: 'Aktiver Tag', refId: ref, attributeXp: { konsistenz: 25 } }, now);
  }
  if (!active && has) return revoke({ ...s, activeDays: s.activeDays.filter((d) => d !== day) }, ref);
  return s;
}

function syncStreakRewards(s: GameState, day: string, now: Date, events: GameEvent[]): GameState {
  let next = s;
  const streaks = allStreaks(next, day);
  for (const t of STREAK_TYPES) {
    for (const m of STREAK_MILESTONES) {
      const key = `${t.id}-${m}`;
      if (streaks[t.id].best >= m && !next.streakRewards.includes(key)) {
        const r = milestoneReward(m);
        next = grant({ ...next, streakRewards: [...next.streakRewards, key] }, { ...r, source: 'streak', label: `${t.label}: ${m} Tage`, attributeXp: { konsistenz: r.xp } }, now);
        events.push({ type: 'streak', label: `${t.icon} ${m}-Tage-Serie: ${t.label}`, ...r });
      }
    }
  }
  return next;
}

function syncAchievements(s: GameState, now: Date, events: GameEvent[]): GameState {
  let next = s;
  // Schleife: Achievement-XP kann weitere Achievements (z. B. Level) freischalten.
  for (let guard = 0; guard < 5; guard++) {
    let changed = false;
    for (const a of ACHIEVEMENTS) {
      if (next.achievements[a.id]) continue;
      const [cur, goal] = a.progress(next);
      if (cur >= goal) {
        next = grant({ ...next, achievements: { ...next.achievements, [a.id]: now.toISOString() } }, { xp: a.xp, coins: a.coins, source: 'achievement', label: a.title }, now);
        events.push({ type: 'achievement', id: a.id, title: a.title, icon: a.icon, xp: a.xp, coins: a.coins });
        changed = true;
      }
    }
    if (!changed) break;
  }
  return next;
}

function syncLevel(prev: GameState, s: GameState, now: Date, events: GameEvent[]): GameState {
  const before = levelFromXp(prev.totalXp).level;
  const after = levelFromXp(s.totalXp).level;
  let next = s;
  for (let l = before + 1; l <= after; l++) {
    const ref = `level:${l}`;
    const reward = levelReward(l);
    // Levelbelohnung nur einmal pro Level – auch nach Undo/erneutem Erreichen.
    if (!next.xpLog.some((e) => e.refId === ref)) next = grant(next, { xp: 0, coins: reward, source: 'level', label: `Level ${l} erreicht`, refId: ref }, now);
    const rankChanged = rankForLevel(l).id !== rankForLevel(l - 1).id;
    events.push({ type: 'levelUp', level: l, rank: rankForLevel(l).id, rankChanged, reward });
  }
  return next;
}

/** Führt nach jeder Änderung alle verknüpften Systeme aus. */
export function finalize(prev: GameState, s: GameState, now: Date, events: GameEvent[] = []): Result {
  const day = dayKey(now);
  let next = syncAutoQuests(s, day, now, events);
  next = syncActiveDay(next, day, now, events);
  next = syncAutoQuests(next, day, now, events); // Monatsquest hängt von aktiven Tagen ab
  next = syncStreakRewards(next, day, now, events);
  next = syncAchievements(next, now, events);
  next = syncLevel(prev, next, now, events);
  next = syncAchievements(next, now, events);
  return { state: next, events };
}

// ---------- Öffentliche Aktionen ----------

export function completeQuest(s: GameState, questId: string, now = new Date()): Result {
  const q = s.quests.find((x) => x.id === questId);
  if (!q || !q.active || q.auto) return { state: s, events: [] };
  const r = addCompletion(s, q, dayKey(now), now);
  if (!r) return { state: s, events: [] };
  let next = r.state;
  if (q.interval === 'once') next = { ...next, quests: next.quests.map((x) => (x.id === q.id ? { ...x, active: false } : x)) };
  return finalize(s, next, now, [r.event]);
}

export function undoQuest(s: GameState, questId: string, now = new Date()): Result {
  const q = s.quests.find((x) => x.id === questId);
  if (!q || q.auto) return { state: s, events: [] };
  const pk = periodKey(q.interval, dayKey(now));
  const c = s.completions.find((x) => x.questId === questId && x.periodKey === pk);
  if (!c) return { state: s, events: [] };
  const next = revoke({ ...s, completions: s.completions.filter((x) => x.id !== c.id) }, c.id);
  return finalize(s, next, now);
}

export function upsertQuest(s: GameState, q: Quest, now = new Date()): Result {
  const exists = s.quests.some((x) => x.id === q.id);
  const quests = exists ? s.quests.map((x) => (x.id === q.id ? q : x)) : [...s.quests, q];
  return finalize(s, { ...s, quests }, now);
}

export function deleteQuest(s: GameState, id: string, now = new Date()): Result {
  // Bereits verdiente XP bleiben erhalten – nur die Quest verschwindet.
  return finalize(s, { ...s, quests: s.quests.filter((q) => q.id !== id) }, now);
}

export function logWorkout(s: GameState, w: Omit<Workout, 'id' | 'xp'>, now = new Date()): Result {
  const sameDay = s.workouts.filter((x) => x.date === w.date).length;
  // XP-Farming verhindern: nur die ersten 2 Trainings pro Tag geben XP.
  const xp = sameDay < 2 ? s.settings.workoutXp + Math.min(30, Math.floor(w.durationMin / 3)) : 0;
  const coins = sameDay < 2 ? s.settings.workoutCoins : 0;
  const workout: Workout = { ...w, id: uid(), xp };
  let next: GameState = { ...s, workouts: [...s.workouts, workout].sort((a, b) => a.date.localeCompare(b.date)) };
  const events: GameEvent[] = [];
  if (xp > 0) {
    const cardio = isCardio(workout);
    const attributeXp: Partial<Record<AttributeKey, number>> = cardio ? { ausdauer: xp } : { staerke: Math.round(xp * 0.8), ausdauer: Math.round(xp * 0.2) };
    next = grant(next, { xp, coins, source: 'workout', label: w.name || 'Training', refId: workout.id, attributeXp }, now);
    events.push({ type: 'quest', title: `Training: ${w.name || 'Workout'}`, xp, coins });
  } else events.push({ type: 'toast', message: 'Training gespeichert (Tageslimit für Trainings-XP erreicht).' });
  return finalize(s, next, now, events);
}

export function deleteWorkout(s: GameState, id: string, now = new Date()): Result {
  const next = revoke({ ...s, workouts: s.workouts.filter((w) => w.id !== id) }, id);
  return finalize(s, next, now);
}

export function addMeal(s: GameState, m: Omit<Meal, 'id'>, now = new Date()): Result {
  return finalize(s, { ...s, meals: [...s.meals, { ...m, id: uid() }] }, now);
}

export function deleteMeal(s: GameState, id: string, now = new Date()): Result {
  return finalize(s, { ...s, meals: s.meals.filter((m) => m.id !== id) }, now);
}

export function updateHealth(s: GameState, day: string, patch: Partial<HealthDay>, now = new Date()): Result {
  const h = { ...healthOf(s, day), ...patch };
  h.waterMl = Math.max(0, Math.round(h.waterMl));
  h.steps = Math.max(0, Math.round(h.steps));
  h.sleepHours = Math.max(0, Math.min(24, h.sleepHours));
  return finalize(s, { ...s, health: { ...s.health, [day]: h } }, now);
}

export function addWeight(s: GameState, kg: number, day: string, now = new Date()): Result {
  const weights = [...s.weights.filter((w) => w.date !== day), { date: day, kg }].sort((a, b) => a.date.localeCompare(b.date));
  return finalize(s, { ...s, weights }, now);
}

export function buyItem(s: GameState, itemId: string, now = new Date()): Result {
  const item = shopItem(itemId);
  if (!item) return { state: s, events: [] };
  const lvl = levelFromXp(s.totalXp).level;
  if (item.minLevel && lvl < item.minLevel) return { state: s, events: [{ type: 'toast', message: `Benötigt Level ${item.minLevel}.` }] };
  if (item.slot !== 'consumable' && s.inventory.owned.includes(itemId)) return { state: s, events: [] };
  if (s.coins < item.price) return { state: s, events: [{ type: 'toast', message: 'Nicht genug Coins.' }] };
  const inventory = item.slot === 'consumable'
    ? { ...s.inventory, streakFreezes: s.inventory.streakFreezes + 1 }
    : { ...s.inventory, owned: [...s.inventory.owned, itemId] };
  const next = { ...s, coins: s.coins - item.price, inventory };
  return finalize(s, next, now, [{ type: 'toast', message: `${item.name} gekauft!` }]);
}

export function equipItem(s: GameState, itemId: string): Result {
  const item = shopItem(itemId);
  if (!item || item.slot === 'consumable' || !s.inventory.owned.includes(itemId)) return { state: s, events: [] };
  return { state: { ...s, inventory: { ...s.inventory, equipped: { ...s.inventory.equipped, [item.slot]: itemId } } }, events: [] };
}

/** Streak-Schutz: schützt den gestrigen Tag, falls er verpasst wurde. */
export function applyStreakFreeze(s: GameState, now = new Date()): Result {
  const y = addDays(dayKey(now), -1);
  if (s.inventory.streakFreezes < 1 || s.activeDays.includes(y) || s.inventory.frozenDays.includes(y)) return { state: s, events: [] };
  const next = { ...s, inventory: { ...s.inventory, streakFreezes: s.inventory.streakFreezes - 1, frozenDays: [...s.inventory.frozenDays, y] } };
  return finalize(s, next, now, [{ type: 'toast', message: '🧊 Gestern ist geschützt – deine Serie lebt!' }]);
}

export function addCustomReward(s: GameState, title: string, cost: number): Result {
  const r = { id: uid(), title: title.trim(), cost: Math.max(1, Math.round(cost)), redeemed: [] };
  return { state: { ...s, inventory: { ...s.inventory, customRewards: [...s.inventory.customRewards, r] } }, events: [] };
}

export function redeemCustomReward(s: GameState, id: string, now = new Date()): Result {
  const r = s.inventory.customRewards.find((x) => x.id === id);
  if (!r) return { state: s, events: [] };
  if (s.coins < r.cost) return { state: s, events: [{ type: 'toast', message: 'Nicht genug Coins.' }] };
  const customRewards = s.inventory.customRewards.map((x) => (x.id === id ? { ...x, redeemed: [...x.redeemed, now.toISOString()] } : x));
  return { state: { ...s, coins: s.coins - r.cost, inventory: { ...s.inventory, customRewards } }, events: [{ type: 'toast', message: `🎁 Belohnung eingelöst: ${r.title}` }] };
}

export function deleteCustomReward(s: GameState, id: string): Result {
  return { state: { ...s, inventory: { ...s.inventory, customRewards: s.inventory.customRewards.filter((x) => x.id !== id) } }, events: [] };
}

export function deleteCategory(s: GameState, id: string): Result {
  if (s.categories.length <= 1) return { state: s, events: [] };
  const fallback = s.categories.find((c) => c.id !== id)!.id;
  return {
    state: { ...s, categories: s.categories.filter((c) => c.id !== id), quests: s.quests.map((q) => (q.categoryId === id ? { ...q, categoryId: fallback } : q)) },
    events: [],
  };
}
