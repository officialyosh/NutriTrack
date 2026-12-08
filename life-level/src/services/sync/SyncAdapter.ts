// Optionale Cloud-Synchronisierung (Zukunft). Der komplette Spielstand ist ein
// versioniertes JSON-Dokument (GameState.schemaVersion) – ideal für Snapshot-Sync
// (z. B. Supabase, Firebase oder iCloud KeyValue). Konflikte: neuester `updatedAt` gewinnt,
// XP-Log und Completions werden per ID zusammengeführt.
import type { GameState } from '@/core/types';

export interface SyncAdapter {
  id: string;
  enabled: boolean;
  push(state: GameState): Promise<void>;
  pull(): Promise<GameState | null>;
}

export const LocalOnlySync: SyncAdapter = {
  id: 'local',
  enabled: false,
  push: async () => {},
  pull: async () => null,
};
