import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { initialState, SCHEMA_VERSION } from '@/core/defaults';
import * as E from '@/core/engine';
import type { GameEvent, GameState } from '@/core/types';
import { storage } from '@/services/storage';

interface Store {
  game: GameState;
  hydrated: boolean;
  events: GameEvent[];
  /** Führt eine Engine-Aktion aus, speichert das Ergebnis und reiht UI-Events ein. */
  run: (fn: (s: GameState) => E.Result) => GameEvent[];
  patch: (fn: (s: GameState) => GameState) => void;
  shiftEvent: () => void;
  pushEvent: (e: GameEvent) => void;
  reset: () => void;
}

const haptic = (s: GameState, events: GameEvent[]) => {
  if (!s.settings.haptics || Platform.OS === 'web' || !events.length) return;
  const big = events.some((e) => e.type === 'levelUp' || e.type === 'achievement');
  (big ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)).catch(() => {});
};

export const useGame = create<Store>()(
  persist(
    (set, get) => ({
      game: initialState(),
      hydrated: false,
      events: [],
      run: (fn) => {
        const { state, events } = fn(get().game);
        set((st) => ({ game: state, events: [...st.events, ...events] }));
        haptic(state, events);
        return events;
      },
      patch: (fn) => set((st) => ({ game: fn(st.game) })),
      shiftEvent: () => set((st) => ({ events: st.events.slice(1) })),
      pushEvent: (e) => set((st) => ({ events: [...st.events, e] })),
      reset: () => set({ game: initialState(), events: [] }),
    }),
    {
      name: 'lifelevel-state',
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => storage),
      partialize: (st) => ({ game: st.game }),
      // Fehlende Felder neuer Versionen werden mit Standardwerten aufgefüllt.
      merge: (persisted, current) => {
        const p = (persisted as { game?: Partial<GameState> } | undefined)?.game;
        if (!p) return current;
        const base = initialState();
        return {
          ...current,
          game: {
            ...base, ...p,
            profile: { ...base.profile, ...p.profile },
            settings: { ...base.settings, ...p.settings },
            inventory: { ...base.inventory, ...p.inventory },
            attributeXp: { ...base.attributeXp, ...p.attributeXp },
          },
        };
      },
      onRehydrateStorage: () => () => useGame.setState({ hydrated: true }),
    },
  ),
);

export const useG = <T,>(sel: (g: GameState) => T) => useGame((st) => sel(st.game));
export const run = (fn: (s: GameState) => E.Result) => useGame.getState().run(fn);
