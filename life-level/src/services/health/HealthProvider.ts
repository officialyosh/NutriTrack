// Abstraktion für Gesundheitsdaten. Heute: manuelle Eingabe.
// Später: HealthKitProvider (z. B. via `react-native-health` / `@kingstinct/react-native-healthkit`)
// implementiert dasselbe Interface; `syncFromProvider` schreibt die Werte über die Engine
// (updateHealth), sodass automatische Quests, Streaks und Achievements ohne Änderung funktionieren.
import type { HealthDay } from '@/core/types';

export interface HealthProvider {
  id: 'manual' | 'healthkit' | 'healthconnect';
  isAvailable(): Promise<boolean>;
  requestPermissions(): Promise<boolean>;
  /** Liefert die für einen Tag verfügbaren Werte (nur Felder, die der Provider kennt). */
  readDay(day: string): Promise<Partial<HealthDay>>;
}

export const ManualHealthProvider: HealthProvider = {
  id: 'manual',
  isAvailable: async () => true,
  requestPermissions: async () => true,
  readDay: async () => ({}),
};

/** Platzhalter für die HealthKit-Integration – bewusst noch nicht in der UI aktiviert. */
export const HealthKitProvider: HealthProvider = {
  id: 'healthkit',
  isAvailable: async () => false,
  requestPermissions: async () => false,
  readDay: async () => ({}),
};

export const activeHealthProvider: HealthProvider = ManualHealthProvider;
