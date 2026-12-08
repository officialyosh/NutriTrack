import type { AttributeKey } from './types';

/** XP, die von Level L auf L+1 benötigt werden. Level 1→2: 100 XP, Level 12→13: ~1.550 XP. */
export function xpToNext(level: number): number {
  return Math.round((100 * Math.pow(level, 1.1)) / 10) * 10;
}

export interface LevelInfo { level: number; xpInLevel: number; xpNeeded: number; progress: number }

/** Level wird immer aus der Gesamt-XP abgeleitet – dadurch kann es nie inkonsistent werden. */
export function levelFromXp(totalXp: number, curve: (l: number) => number = xpToNext): LevelInfo {
  let level = 1;
  let rest = Math.max(0, Math.floor(totalXp));
  while (rest >= curve(level)) {
    rest -= curve(level);
    level++;
  }
  const xpNeeded = curve(level);
  return { level, xpInLevel: rest, xpNeeded, progress: rest / xpNeeded };
}

export const attributeCurve = (l: number) => Math.round((60 * Math.pow(l, 1.15)) / 5) * 5;
export const attributeLevel = (xp: number) => levelFromXp(xp, attributeCurve);

export const RANKS = [
  { id: 'E', minLevel: 1, color: '#8A93A6' },
  { id: 'D', minLevel: 5, color: '#4ADE80' },
  { id: 'C', minLevel: 10, color: '#22D3EE' },
  { id: 'B', minLevel: 20, color: '#3B82F6' },
  { id: 'A', minLevel: 30, color: '#8B5CF6' },
  { id: 'S', minLevel: 45, color: '#F59E0B' },
  { id: 'SS', minLevel: 60, color: '#F97316' },
  { id: 'SSS', minLevel: 80, color: '#F43F5E' },
] as const;

export function rankForLevel(level: number) {
  let r: (typeof RANKS)[number] = RANKS[0];
  for (const rank of RANKS) if (level >= rank.minLevel) r = rank;
  return r;
}

export function nextRank(level: number) {
  return RANKS.find((r) => r.minLevel > level) ?? null;
}

/** Coin-Belohnung für das Erreichen eines Levels (Meilensteine geben mehr). */
export function levelReward(level: number): number {
  if (level % 10 === 0) return 250;
  if (level % 5 === 0) return 100;
  return 20;
}

export const ATTRIBUTES: { key: AttributeKey; name: string; icon: string; color: string; desc: string }[] = [
  { key: 'staerke', name: 'STÄRKE', icon: '💪', color: '#F43F5E', desc: 'Krafttraining, Liegestütze, Kraftquests' },
  { key: 'ausdauer', name: 'AUSDAUER', icon: '🫀', color: '#F97316', desc: 'Cardio, Schritte, Spaziergänge' },
  { key: 'disziplin', name: 'DISZIPLIN', icon: '🎯', color: '#8B5CF6', desc: 'Routinen, Aufstehen, Planung, Handyfrei' },
  { key: 'gesundheit', name: 'GESUNDHEIT', icon: '🌿', color: '#4ADE80', desc: 'Schlaf, Wasser, Ernährung' },
  { key: 'intelligenz', name: 'INTELLIGENZ', icon: '🧠', color: '#22D3EE', desc: 'Lesen, Lernen' },
  { key: 'konsistenz', name: 'KONSISTENZ', icon: '🔗', color: '#3B82F6', desc: '+5 je erledigter Quest, +25 je aktivem Tag' },
];
