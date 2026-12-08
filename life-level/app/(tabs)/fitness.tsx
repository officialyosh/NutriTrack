import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { confirm } from '@/components/confirm';
import { router } from 'expo-router';
import { addDays, dayKey, formatDay, weekStart } from '@/core/dates';
import { MUSCLES } from '@/core/defaults';
import { addWeight, deleteWorkout } from '@/core/engine';
import { personalRecords, strengthHistory } from '@/core/stats';
import { allStreaks } from '@/core/streaks';
import { BarChart, LineChart, MonthCalendar } from '@/components/charts';
import { Button, Card, Chip, Empty, Field, ProgressBar, Row, Screen, Stat, T } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export default function Fitness() {
  const g = useGame((s) => s.game);
  const today = dayKey();
  const [weight, setWeight] = useState('');
  const [cal, setCal] = useState(() => ({ y: new Date().getFullYear(), m: new Date().getMonth() }));
  const prs = useMemo(() => personalRecords(g), [g]);
  const [exId, setExId] = useState<string | null>(null);
  const selected = exId ?? prs[0]?.id ?? null;
  const history = useMemo(() => (selected ? strengthHistory(g, selected) : []), [g, selected]);

  const ws = weekStart(today);
  const weekDays = new Set(g.workouts.filter((w) => w.date >= ws && w.date <= addDays(ws, 6)).map((w) => w.date)).size;
  const totalMin = g.workouts.reduce((a, w) => a + w.durationMin, 0);
  const streak = allStreaks(g, today).workout;
  const currentWeight = g.weights[g.weights.length - 1]?.kg;
  const startWeight = g.weights[0]?.kg;

  const marked: Record<string, number> = {};
  for (const w of g.workouts) marked[w.date] = (marked[w.date] ?? 0) + 1;

  const since = addDays(today, -29);
  const muscleSets = MUSCLES.map((m) => ({
    label: m.name.slice(0, 3),
    value: g.workouts.filter((w) => w.date >= since).flatMap((w) => w.exercises).filter((e) => e.muscle === m.key).reduce((a, e) => a + e.sets.length, 0),
  }));

  const saveWeight = () => {
    const kg = Number(weight);
    if (!kg || kg < 20 || kg > 400) return;
    run((s) => addWeight(s, kg, today));
    setWeight('');
  };

  return (
    <Screen title="Fitness" subtitle="TRAINING & KÖRPER">
      <Button title="Training starten / loggen" icon="🏋️" onPress={() => router.push('/workout')} style={{ marginBottom: 14 }} />

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ color: C.text, fontWeight: '800' }}>Wochenziel</Text>
          <Text style={{ color: C.cyan, fontWeight: '800' }}>{weekDays} / {g.profile.trainingPerWeek} Trainingstage</Text>
        </Row>
        <ProgressBar value={weekDays / g.profile.trainingPerWeek} />
        <Row style={{ marginTop: 14 }}>
          <Stat label="Einheiten" value={fmt(g.workouts.length)} />
          <Stat label="Stunden" value={fmt(totalMin / 60, 1)} />
          <Stat label="Serie" value={`${streak.current} T`} sub={`Rekord ${streak.best}`} color={C.orange} />
        </Row>
      </Card>

      {T.h2('Trainingskalender')}
      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <Pressable hitSlop={10} onPress={() => setCal((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }))}><Text style={{ color: C.cyan, fontSize: 18 }}>‹</Text></Pressable>
          <Text style={{ color: C.text, fontWeight: '800' }}>{MONTHS[cal.m]} {cal.y}</Text>
          <Pressable hitSlop={10} onPress={() => setCal((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }))}><Text style={{ color: C.cyan, fontSize: 18 }}>›</Text></Pressable>
        </Row>
        <MonthCalendar year={cal.y} month={cal.m} marked={marked} />
        <Text style={{ color: C.dim, fontSize: 11, marginTop: 8 }}>{Object.keys(marked).filter((d) => d.startsWith(`${cal.y}-${String(cal.m + 1).padStart(2, '0')}`)).length} Trainingstage in diesem Monat</Text>
      </Card>

      {T.h2('Körpergewicht')}
      <Card>
        <Row>
          <Stat label="Aktuell" value={currentWeight ? `${fmt(currentWeight, 1)} kg` : '–'} />
          <Stat label="Ziel" value={`${fmt(g.profile.targetWeightKg, 1)} kg`} />
          <Stat label="Veränderung" value={currentWeight && startWeight ? `${currentWeight - startWeight > 0 ? '+' : ''}${fmt(currentWeight - startWeight, 1)}` : '–'} color={C.cyan} />
        </Row>
        <Text style={{ color: C.dim, fontSize: 12, marginTop: 6 }}>Größe: {g.profile.heightCm} cm</Text>
        <View style={{ marginTop: 10 }}>
          <LineChart data={g.weights.slice(-20).map((w) => ({ label: w.date.slice(8) + '.' + w.date.slice(5, 7), value: w.kg }))} unit="kg" />
        </View>
        <Row style={{ marginTop: 10, alignItems: 'flex-end' }}>
          <Field style={{ flex: 1, marginBottom: 0 }} label="GEWICHT HEUTE" value={weight} onChangeText={setWeight} numeric suffix="kg" placeholder={currentWeight ? String(currentWeight) : '80'} />
          <Button small title="Speichern" onPress={saveWeight} disabled={!Number(weight)} />
        </Row>
      </Card>

      {T.h2('Kraftentwicklung')}
      <Card>
        {prs.length ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {prs.slice(0, 10).map((p) => <Chip key={p.id} label={p.name} active={p.id === selected} onPress={() => setExId(p.id)} />)}
            </View>
            <LineChart data={history.map((h) => ({ label: h.date.slice(8) + '.' + h.date.slice(5, 7), value: Math.round(h.value) }))} color={C.violet} unit="geschätztes 1RM (kg)" />
          </>
        ) : <Empty text="Logge Trainings mit Gewichten, um deine Kraftentwicklung zu sehen." />}
      </Card>

      {T.h2('Persönliche Rekorde')}
      <Card>
        {prs.length ? prs.map((p) => (
          <Row key={p.id} style={{ justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.border }}>
            <View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '700' }}>🏆 {p.name}</Text><Text style={{ color: C.dim, fontSize: 11 }}>{formatDay(p.date)}</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ color: C.amber, fontWeight: '800' }}>{fmt(p.weight, 1)} kg × {p.reps}</Text><Text style={{ color: C.dim, fontSize: 11 }}>1RM ≈ {fmt(p.e1rm, 1)} kg</Text></View>
          </Row>
        )) : <Empty text="Noch keine Rekorde." />}
      </Card>

      {T.h2('Muskelgruppen · Sätze (30 Tage)')}
      <Card><BarChart data={muscleSets} color={C.red} color2={C.violet} /></Card>

      {T.h2('Trainingshistorie')}
      {g.workouts.length ? [...g.workouts].reverse().slice(0, 30).map((w) => (
        <Card key={w.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '800', fontSize: 16 }}>{w.name}</Text>
              <Text style={{ color: C.dim, fontSize: 12 }}>{formatDay(w.date)} · {w.durationMin} min · {w.exercises.reduce((a, e) => a + e.sets.length, 0)} Sätze</Text>
            </View>
            <Text style={{ color: w.xp ? C.cyan : C.dim, fontWeight: '800' }}>{w.xp ? `+${w.xp} XP` : '0 XP'}</Text>
          </Row>
          {w.exercises.map((e, i) => (
            <Text key={i} style={{ color: C.sub, fontSize: 13, marginTop: 6 }}>
              • {e.name}: {e.sets.map((s) => (e.muscle === 'cardio' ? `${s.reps} min` : `${s.reps}×${fmt(s.weight, 1)}kg`)).join(', ')}
            </Text>
          ))}
          {w.note ? <Text style={{ color: C.dim, fontStyle: 'italic', marginTop: 6 }}>{w.note}</Text> : null}
          <Pressable onPress={() => confirm('Training löschen?', 'Die dafür erhaltenen XP werden abgezogen.', () => run((s) => deleteWorkout(s, w.id)))} style={{ alignSelf: 'flex-end', marginTop: 8 }}>
            <Text style={{ color: C.red, fontSize: 12, fontWeight: '700' }}>Löschen</Text>
          </Pressable>
        </Card>
      )) : <Empty text="Noch keine Trainings – starte dein erstes!" />}
    </Screen>
  );
}
