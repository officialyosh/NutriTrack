import React, { useMemo, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { levelFromXp } from '@/core/leveling';
import { seriesFor, summary, xpSeries, type Range } from '@/core/stats';
import { allStreaks, STREAK_TYPES } from '@/core/streaks';
import { BarChart, LineChart } from '@/components/charts';
import { Card, Row, Screen, Segmented, Stat, T } from '@/components/ui';
import { useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';

export default function Stats() {
  const g = useGame((s) => s.game);
  const [range, setRange] = useState<Range>('woche');
  const sum = useMemo(() => summary(g, range), [g, range]);
  const xp = useMemo(() => xpSeries(g, range), [g, range]);
  const sleep = useMemo(() => seriesFor(g, range, 'sleep'), [g, range]);
  const steps = useMemo(() => seriesFor(g, range, 'steps'), [g, range]);
  const kcal = useMemo(() => seriesFor(g, range, 'kcal'), [g, range]);
  const train = useMemo(() => seriesFor(g, range, 'workoutMin'), [g, range]);
  const streaks = allStreaks(g);
  const lvl = levelFromXp(g.totalXp);
  const label = { tag: 'Heute', woche: 'Letzte 7 Tage', monat: 'Letzte 30 Tage', jahr: 'Letzte 12 Monate' }[range];
  const sub = range === 'tag' ? '(Diagramme: letzte 7 Tage)' : '';

  return (
    <Screen title="Statistiken" subtitle="DEIN FORTSCHRITT" right={<Pressable onPress={() => router.back()}><Text style={{ color: C.cyan, fontWeight: '700' }}>Fertig</Text></Pressable>}>
      <Segmented value={range} onChange={setRange} options={[{ value: 'tag', label: 'Tag' }, { value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]} />

      <Card>
        <Row><Stat label="Gesamt-XP" value={fmt(g.totalXp)} color={C.cyan} /><Stat label="Level" value={String(lvl.level)} /><Stat label="Quests gesamt" value={fmt(g.completions.length)} /></Row>
      </Card>

      {T.h2(label)}
      <Card>
        <Row><Stat label="XP" value={fmt(sum.xp)} color={C.cyan} /><Stat label="Quests" value={fmt(sum.quests)} /><Stat label="Aktive Tage" value={fmt(sum.activeDays)} /></Row>
        <Row style={{ marginTop: 12 }}><Stat label="Trainings" value={fmt(sum.workouts)} /><Stat label="Trainingsstd." value={fmt(sum.trainingHours, 1)} /><Stat label="Ø Schlaf" value={sum.avgSleep ? `${fmt(sum.avgSleep, 1)} h` : '–'} /></Row>
        <Row style={{ marginTop: 12 }}><Stat label="Ø Schritte" value={sum.avgSteps ? fmt(sum.avgSteps) : '–'} /><Stat label="Ø kcal" value={sum.avgKcal ? fmt(sum.avgKcal) : '–'} sub={`Ziel ${fmt(g.profile.kcalGoal)}`} /><Stat label="Ø Protein" value={sum.avgProtein ? `${fmt(sum.avgProtein)} g` : '–'} sub={`Ziel ${g.profile.proteinGoal} g`} /></Row>
        <Text style={{ color: C.dim, fontSize: 11, marginTop: 10 }}>Durchschnitte nur über Tage mit Einträgen ({sum.trackedNutritionDays} Tage Ernährung erfasst).</Text>
      </Card>

      {T.h2('XP-Verlauf')}
      <Card><BarChart data={xp} unit=" XP" /></Card>
      {T.h2(`Trainingsminuten ${sub}`)}
      <Card><BarChart data={train} color={C.red} color2={C.violet} unit=" min" /></Card>
      {T.h2(`Schlaf ${sub}`)}
      <Card><BarChart data={sleep} goal={g.profile.sleepGoal} color={C.violet} color2={C.blue} unit=" h" /></Card>
      {T.h2(`Schritte ${sub}`)}
      <Card><BarChart data={steps} goal={g.profile.stepGoal} color={C.green} color2={C.cyan} /></Card>
      {T.h2(`Kalorien ${sub}`)}
      <Card><BarChart data={kcal} goal={g.profile.kcalGoal} color={C.amber} color2={C.red} unit=" kcal" /></Card>
      {T.h2('Körpergewicht')}
      <Card><LineChart data={g.weights.slice(-30).map((w) => ({ label: `${w.date.slice(8)}.${w.date.slice(5, 7)}`, value: w.kg }))} unit="kg" /></Card>
      {T.h2('Serien')}
      <Card>
        {STREAK_TYPES.map((t) => (
          <Row key={t.id} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
            <Text style={{ color: C.sub }}>{t.icon} {t.label}</Text>
            <Text style={{ color: C.text, fontWeight: '800' }}>{streaks[t.id].current} <Text style={{ color: C.dim, fontWeight: '500' }}>· Rekord {streaks[t.id].best}</Text></Text>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
