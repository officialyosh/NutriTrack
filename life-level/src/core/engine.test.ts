import { describe, expect, it } from 'vitest';
import { initialState } from './defaults';
import { addDays, dayKey } from './dates';
import * as E from './engine';
import { levelFromXp, rankForLevel, xpToNext } from './leveling';
import { computeStreak } from './streaks';
import { personalRecords, summary } from './stats';
import type { GameState } from './types';

const NOW = new Date(2026, 11, 8, 12, 0, 0);
const TODAY = dayKey(NOW);
const fresh = (): GameState => ({ ...initialState(NOW), onboarded: true });

describe('Leveling', () => {
  it('leitet Level aus Gesamt-XP ab', () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, xpInLevel: 0, xpNeeded: 100 });
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(99).level).toBe(1);
    expect(xpToNext(12)).toBeGreaterThan(1400);
  });
  it('vergibt Ränge nach Level', () => {
    expect(rankForLevel(1).id).toBe('E');
    expect(rankForLevel(12).id).toBe('C');
    expect(rankForLevel(80).id).toBe('SSS');
  });
});

describe('Quests', () => {
  it('vergibt XP genau einmal pro Zeitraum (kein Doppel-Tap)', () => {
    let s = fresh();
    s = E.completeQuest(s, 'q_read', NOW).state;
    const xp = s.totalXp;
    s = E.completeQuest(s, 'q_read', NOW).state;
    s = E.completeQuest(s, 'q_read', NOW).state;
    expect(s.totalXp).toBe(xp);
    expect(s.completions.filter((c) => c.questId === 'q_read')).toHaveLength(1);
    // Am nächsten Tag wieder möglich
    const tomorrow = new Date(2026, 11, 9, 9);
    s = E.completeQuest(s, 'q_read', tomorrow).state;
    expect(s.completions.filter((c) => c.questId === 'q_read')).toHaveLength(2);
  });
  it('gibt XP, Coins, Attribut-XP und schaltet FIRST STEP frei', () => {
    const r = E.completeQuest(fresh(), 'q_read', NOW);
    expect(r.state.attributeXp.intelligenz).toBe(15);
    expect(r.state.attributeXp.konsistenz).toBe(5);
    expect(r.state.achievements.first_step).toBeTruthy();
    expect(r.events.some((e) => e.type === 'achievement')).toBe(true);
    expect(r.state.totalXp).toBe(15 + 25); // Quest + Achievement
  });
  it('Undo macht die Buchung exakt rückgängig', () => {
    let s = E.completeQuest(fresh(), 'q_read', NOW).state;
    const before = s.totalXp;
    s = E.undoQuest(s, 'q_read', NOW).state;
    expect(s.totalXp).toBe(before - 15);
    expect(s.attributeXp.intelligenz).toBe(0);
  });
  it('automatische Quests können nicht manuell abgehakt werden', () => {
    const s = E.completeQuest(fresh(), 'q_water', NOW).state;
    expect(s.completions).toHaveLength(0);
  });
  it('Wasser-Logging schließt Wasser-Quest automatisch ab und öffnet sie bei Korrektur wieder', () => {
    let s = E.updateHealth(fresh(), TODAY, { waterMl: 2000 }, NOW).state;
    expect(E.isCompleted(s, s.quests.find((q) => q.id === 'q_water')!, TODAY)).toBe(true);
    s = E.updateHealth(s, TODAY, { waterMl: 1500 }, NOW).state;
    expect(E.isCompleted(s, s.quests.find((q) => q.id === 'q_water')!, TODAY)).toBe(false);
  });
  it('Level-Up erzeugt Event und Coin-Belohnung', () => {
    let s = fresh();
    s = E.upsertQuest(s, { ...s.quests[0], id: 'big', auto: undefined, xp: 500, title: 'Big' }, NOW).state;
    const r = E.completeQuest(s, 'big', NOW);
    expect(r.events.filter((e) => e.type === 'levelUp').length).toBeGreaterThanOrEqual(2);
    expect(r.state.xpLog.some((e) => e.refId === 'level:2')).toBe(true);
  });
});

describe('Training & Ernährung', () => {
  const w = { date: TODAY, name: 'Push', durationMin: 60, exercises: [{ exerciseId: 'brust_bankdruecken', name: 'Bankdrücken', muscle: 'brust' as const, sets: [{ reps: 5, weight: 100 }, { reps: 8, weight: 90 }] }] };
  it('Training gibt XP, STÄRKE und erfüllt die Krafttraining-Quest', () => {
    const s = E.logWorkout(fresh(), w, NOW).state;
    expect(s.attributeXp.staerke).toBeGreaterThan(0);
    expect(E.isCompleted(s, s.quests.find((q) => q.id === 'q_gym')!, TODAY)).toBe(true);
    expect(personalRecords(s)[0]).toMatchObject({ weight: 100, reps: 5 });
  });
  it('Training löschen nimmt Training-XP zurück', () => {
    let s = E.logWorkout(fresh(), w, NOW).state;
    s = E.deleteWorkout(s, s.workouts[0].id, NOW).state;
    expect(s.xpLog.some((e) => e.source === 'workout')).toBe(false);
    expect(s.completions.some((c) => c.questId === 'q_gym')).toBe(false);
  });
  it('max. 2 Trainings pro Tag geben XP', () => {
    let s = fresh();
    for (let i = 0; i < 4; i++) s = E.logWorkout(s, w, NOW).state;
    expect(s.workouts.filter((x) => x.xp > 0)).toHaveLength(2);
  });
  it('Proteinziel über Mahlzeiten', () => {
    const s = E.addMeal(fresh(), { date: TODAY, name: 'Shake', type: 'snack', kcal: 400, protein: 170, carbs: 10, fat: 5 }, NOW).state;
    expect(E.isCompleted(s, s.quests.find((q) => q.id === 'q_protein')!, TODAY)).toBe(true);
    expect(summary(s, 'woche', TODAY).avgProtein).toBe(170);
  });
});

describe('Streaks & Shop', () => {
  it('Serie zählt bis gestern, Rekord bleibt erhalten', () => {
    const days = [addDays(TODAY, -1), addDays(TODAY, -2), addDays(TODAY, -10), addDays(TODAY, -11), addDays(TODAY, -12), addDays(TODAY, -13)];
    expect(computeStreak(days, TODAY)).toEqual({ current: 2, best: 4 });
  });
  it('Shop: Kauf nur mit genug Coins, Streak-Schutz rettet gestern', () => {
    let s = { ...fresh(), coins: 100 };
    expect(E.buyItem(s, 'streak_freeze', NOW).state.coins).toBe(100);
    s = { ...s, coins: 500, activeDays: [addDays(TODAY, -2)] };
    s = E.buyItem(s, 'streak_freeze', NOW).state;
    expect(s.inventory.streakFreezes).toBe(1);
    s = E.applyStreakFreeze(s, NOW).state;
    expect(s.inventory.frozenDays).toContain(addDays(TODAY, -1));
  });
});
