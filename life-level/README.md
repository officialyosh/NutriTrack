# LIFE LEVEL – Deine persönliche Life-RPG-App

Gamifiziert dein echtes Leben: Quests, XP, Level, Ränge (E → SSS), Attribute, Streaks, Achievements,
Coins-Shop – verknüpft mit Training, Ernährung, Schlaf, Wasser und Schritten. 100 % lokal, ohne Konto, ohne Abo.

## Starten
```bash
cd life-level
npm install
npx expo start          # QR-Code mit Expo Go (iPhone) scannen
npx expo start --web    # im Browser
npm test                # Engine-Tests (vitest)
npm run typecheck
```

## Tech-Stack
Expo SDK 58 · React Native · TypeScript · Expo Router · Zustand (persist → AsyncStorage) · react-native-svg (eigene Charts) · expo-haptics · expo-notifications

## Architektur
```
app/                       Expo-Router-Screens
  (tabs)/index.tsx         HOME – Level, Rang, XP, Tagesfortschritt, Streak, Gesundheitsringe, Tagesquests
  (tabs)/fitness.tsx       FITNESS – Wochenziel, Kalender, Gewicht, Kraftverlauf (1RM), PRs, Muskelgruppen, Historie
  (tabs)/health.tsx        HEALTH – Kalorien/Makros/Wasser, Mahlzeiten, Schlaf, Schritte, Wohlbefinden, Wochenstatistik
  (tabs)/quests.tsx        QUESTS – täglich/wöchentlich/monatlich/eigene, Kategorien, Aktivieren
  (tabs)/profile.tsx       PROFILE – Charakter, Attribute (mit XP-Herkunft), Serien, Erfolge
  workout.tsx              Trainings-Logger mit Übungsbibliothek (8 Muskelgruppen)
  quest-edit.tsx           Quest erstellen/bearbeiten/löschen
  stats.tsx · achievements.tsx · shop.tsx · settings.tsx · onboarding.tsx
src/core/                  Reine Spiellogik, ohne UI → vollständig testbar
  engine.ts                Alle Aktionen (state, now) → { state, events } + Verknüpfung aller Systeme
  leveling.ts · streaks.ts · achievements.ts · shop.ts · stats.ts · defaults.ts · types.ts
src/store/useGame.ts       Zustand-Store, persistiert & versioniert (schemaVersion + merge-Migration)
src/services/              storage, Export, Benachrichtigungen,
  health/HealthProvider.ts Schnittstelle für Apple Health / HealthKit (vorbereitet)
  sync/SyncAdapter.ts      Schnittstelle für optionale Cloud-Synchronisierung (vorbereitet)
```

## Kernregeln
- **Level** wird immer aus der Gesamt-XP berechnet (`xpToNext(L) ≈ 100·L^1.1`) → nie inkonsistent.
- **Keine doppelten XP:** pro Quest und Zeitraum (Tag/ISO-Woche/Monat) max. eine Erledigung (Engine-Prüfung + UI-Sperre).
  Undo bucht exakt die gespeicherten XP/Coins/Attribut-XP zurück.
- **Automatische Quests (⚙︎)** erfüllen sich aus erfassten Daten (Wasser, Schritte, Schlaf, Protein, Kalorien ±10 %, Krafttraining, Cardio,
  Trainingstage/Woche, aktive Tage/Monat) und öffnen sich wieder, wenn Daten korrigiert werden.
- **Attribute:** Quest-XP werden auf die zugeordneten Attribute verteilt; +5 KONSISTENZ je Quest, +25 je aktivem Tag.
  Krafttraining → STÄRKE (80 %) / AUSDAUER (20 %), Cardio → AUSDAUER.
- **Streaks:** aktive Tage, Training, Wasser, Ernährung – aktuelle Serie + Rekord, Meilenstein-Belohnungen (3/7/14/30/60/100/365).
  Verpasste Tage löschen nie XP/Level; Streak-Schutz aus dem Shop.
- Trainings-XP max. für 2 Einheiten pro Tag (Anti-Farming). Gelöschte Trainings ziehen ihre XP ab.
- Keine medizinischen Diagnosen – alle Werte dienen nur der Motivation.

## Roadmap
- HealthKit-Provider implementieren (`src/services/health`) → Schritte/Schlaf automatisch.
- Cloud-Sync-Adapter (`src/services/sync`), z. B. Supabase.
- Bei großen Datenmengen: Storage-Adapter auf expo-sqlite umstellen (Interface bleibt gleich).
