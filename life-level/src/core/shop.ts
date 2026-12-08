export type ShopSlot = 'frame' | 'avatar' | 'badge' | 'animation' | 'consumable';
export interface ShopItem { id: string; slot: ShopSlot; name: string; price: number; preview: string; color?: string; minLevel?: number }

export const SHOP: ShopItem[] = [
  { id: 'frame_basic', slot: 'frame', name: 'Standard', price: 0, preview: '◯', color: '#2A3040' },
  { id: 'frame_cyan', slot: 'frame', name: 'Cyan Glow', price: 150, preview: '◯', color: '#22D3EE' },
  { id: 'frame_violet', slot: 'frame', name: 'Void Violet', price: 250, preview: '◯', color: '#8B5CF6' },
  { id: 'frame_gold', slot: 'frame', name: 'Champion Gold', price: 600, preview: '◯', color: '#F59E0B', minLevel: 10 },
  { id: 'frame_crimson', slot: 'frame', name: 'Crimson S-Rank', price: 1200, preview: '◯', color: '#F43F5E', minLevel: 45 },
  { id: 'avatar_rookie', slot: 'avatar', name: 'Rookie', price: 0, preview: '🧑' },
  { id: 'avatar_ninja', slot: 'avatar', name: 'Shadow', price: 200, preview: '🥷' },
  { id: 'avatar_knight', slot: 'avatar', name: 'Knight', price: 300, preview: '🛡️' },
  { id: 'avatar_mage', slot: 'avatar', name: 'Mage', price: 300, preview: '🧙' },
  { id: 'avatar_dragon', slot: 'avatar', name: 'Dragon', price: 800, preview: '🐉', minLevel: 20 },
  { id: 'avatar_robot', slot: 'avatar', name: 'Cyborg', price: 500, preview: '🤖' },
  { id: 'badge_none', slot: 'badge', name: 'Keins', price: 0, preview: '–' },
  { id: 'badge_flame', slot: 'badge', name: 'Flamme', price: 100, preview: '🔥' },
  { id: 'badge_bolt', slot: 'badge', name: 'Blitz', price: 100, preview: '⚡' },
  { id: 'badge_crown', slot: 'badge', name: 'Krone', price: 400, preview: '👑', minLevel: 15 },
  { id: 'badge_diamond', slot: 'badge', name: 'Diamant', price: 700, preview: '💎' },
  { id: 'anim_classic', slot: 'animation', name: 'Classic Pulse', price: 0, preview: '✦' },
  { id: 'anim_nova', slot: 'animation', name: 'Nova Burst', price: 300, preview: '✺' },
  { id: 'anim_storm', slot: 'animation', name: 'Electric Storm', price: 500, preview: 'ϟ' },
  { id: 'streak_freeze', slot: 'consumable', name: 'Streak-Schutz', price: 120, preview: '🧊' },
];
export const shopItem = (id: string) => SHOP.find((i) => i.id === id);
