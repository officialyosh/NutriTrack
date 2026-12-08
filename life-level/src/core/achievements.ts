import { levelFromXp } from './leveling';
import { allStreaks } from './streaks';
import type { GameState } from './types';

export interface AchievementDef {
  id: string; title: string; description: string; icon: string; xp: number; coins: number;
  /** Fortschritt [aktuell, Ziel] – freigeschaltet, wenn aktuell >= Ziel. */
  progress: (s: GameState) => [number, number];
}

const quests = (s: GameState) => s.completions.length;
const workouts = (s: GameState) => s.workouts.length;
const level = (s: GameState) => levelFromXp(s.totalXp).level;
const bestActive = (s: GameState) => allStreaks(s).quests.best;

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_step', title: 'FIRST STEP', description: 'Erste Quest abgeschlossen.', icon: '👣', xp: 25, coins: 10, progress: (s) => [quests(s), 1] },
  { id: 'first_workout', title: 'FIRST BLOOD', description: 'Erstes Training geloggt.', icon: '🩸', xp: 25, coins: 10, progress: (s) => [workouts(s), 1] },
  { id: 'warrior', title: 'WARRIOR', description: '10 Trainingseinheiten absolviert.', icon: '⚔️', xp: 100, coins: 40, progress: (s) => [workouts(s), 10] },
  { id: 'beast_mode', title: 'BEAST MODE', description: '50 Trainingseinheiten absolviert.', icon: '🦍', xp: 400, coins: 150, progress: (s) => [workouts(s), 50] },
  { id: 'centurion', title: 'CENTURION', description: '100 Trainingseinheiten absolviert.', icon: '🛡️', xp: 800, coins: 300, progress: (s) => [workouts(s), 100] },
  { id: 'quest_25', title: 'ADVENTURER', description: '25 Quests abgeschlossen.', icon: '🗺️', xp: 75, coins: 25, progress: (s) => [quests(s), 25] },
  { id: 'iron_mind', title: 'IRON MIND', description: '100 Quests abgeschlossen.', icon: '🧠', xp: 250, coins: 100, progress: (s) => [quests(s), 100] },
  { id: 'quest_500', title: 'LEGEND', description: '500 Quests abgeschlossen.', icon: '👑', xp: 1000, coins: 400, progress: (s) => [quests(s), 500] },
  { id: 'week_one', title: 'ON FIRE', description: '7 aktive Tage in Folge.', icon: '🔥', xp: 100, coins: 40, progress: (s) => [bestActive(s), 7] },
  { id: 'consistency', title: 'CONSISTENCY', description: '30 Tage konsequent geblieben (aktive Tage gesamt).', icon: '📆', xp: 300, coins: 120, progress: (s) => [s.activeDays.length, 30] },
  { id: 'unstoppable', title: 'UNSTOPPABLE', description: '30-Tage-Streak erreicht.', icon: '⚡', xp: 500, coins: 200, progress: (s) => [bestActive(s), 30] },
  { id: 'level_5', title: 'RISING', description: 'Level 5 erreicht.', icon: '🌱', xp: 50, coins: 25, progress: (s) => [level(s), 5] },
  { id: 'level_10', title: 'LEVEL UP', description: 'Level 10 erreicht.', icon: '⬆️', xp: 150, coins: 60, progress: (s) => [level(s), 10] },
  { id: 'level_25', title: 'VETERAN', description: 'Level 25 erreicht.', icon: '🎖️', xp: 400, coins: 150, progress: (s) => [level(s), 25] },
  { id: 'hydrated', title: 'HYDRATED', description: '14 Tage Wasserziel in Folge.', icon: '💧', xp: 150, coins: 50, progress: (s) => [allStreaks(s).water.best, 14] },
  { id: 'clean_eater', title: 'CLEAN EATER', description: '7 Tage Ernährungsziele in Folge.', icon: '🥗', xp: 150, coins: 50, progress: (s) => [allStreaks(s).nutrition.best, 7] },
  { id: 'sleeper', title: 'DREAM KEEPER', description: '7 Nächte das Schlafziel erreicht.', icon: '🌙', xp: 100, coins: 40,
    progress: (s) => [Object.values(s.health).filter((h) => h.sleepHours >= s.profile.sleepGoal).length, 7] },
  { id: 'tracker', title: 'BODY TRACKER', description: '10 Gewichtseinträge erfasst.', icon: '⚖️', xp: 75, coins: 25, progress: (s) => [s.weights.length, 10] },
  { id: 'rich', title: 'TREASURE', description: '1.000 Coins insgesamt verdient.', icon: '💰', xp: 100, coins: 0,
    progress: (s) => [s.xpLog.reduce((a, e) => a + Math.max(0, e.coins), 0), 1000] },
];
