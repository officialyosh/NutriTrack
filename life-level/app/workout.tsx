import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { addDays, dayKey, formatDay } from '@/core/dates';
import { EXERCISES, MUSCLES } from '@/core/defaults';
import { logWorkout } from '@/core/engine';
import type { MuscleGroup, WorkoutExercise } from '@/core/types';
import { Button, Card, Chip, Field, Label, Row, Screen, Sheet, T, s as ui } from '@/components/ui';
import { run, useG } from '@/store/useGame';
import { C } from '@/theme';

type DraftSet = { reps: string; weight: string };
type Draft = Omit<WorkoutExercise, 'sets'> & { sets: DraftSet[] };

export default function WorkoutLogger() {
  const [name, setName] = useState('');
  const [date, setDate] = useState(dayKey());
  const [duration, setDuration] = useState('');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<Draft[]>([]);
  const [picker, setPicker] = useState(false);
  const [muscle, setMuscle] = useState<MuscleGroup>('brust');
  const [search, setSearch] = useState('');
  const started = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const saving = useRef(false);
  const lastSets = useG((g) => g.workouts);

  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - started.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const addExercise = (id: string) => {
    const ex = EXERCISES.find((e) => e.id === id)!;
    // Letzte Werte dieser Übung als Vorschlag übernehmen
    const prev = [...lastSets].reverse().flatMap((w) => w.exercises).find((e) => e.exerciseId === id);
    const first = prev?.sets[prev.sets.length - 1];
    setItems((it) => [...it, { exerciseId: ex.id, name: ex.name, muscle: ex.muscle, sets: [{ reps: first ? String(first.reps) : ex.muscle === 'cardio' ? '20' : '10', weight: first ? String(first.weight) : ex.bodyweight || ex.muscle === 'cardio' ? '0' : '' }] }]);
    setPicker(false);
    setSearch('');
  };

  const updateSet = (i: number, j: number, k: keyof DraftSet, v: string) =>
    setItems((it) => it.map((e, a) => (a !== i ? e : { ...e, sets: e.sets.map((st, b) => (b !== j ? st : { ...st, [k]: v.replace(',', '.').replace(/[^0-9.]/g, '') })) })));

  const valid = items.length > 0 && items.every((e) => e.sets.every((st) => Number(st.reps) > 0));
  const mins = Number(duration) || Math.max(1, Math.round(elapsed / 60));

  const save = () => {
    if (!valid || saving.current) return;
    saving.current = true;
    const exercises: WorkoutExercise[] = items.map((e) => ({ ...e, sets: e.sets.map((st) => ({ reps: Number(st.reps), weight: Number(st.weight) || 0 })) }));
    const autoName = name.trim() || [...new Set(items.map((e) => MUSCLES.find((m) => m.key === e.muscle)!.name))].join(' / ');
    const cardioMin = exercises.filter((e) => e.muscle === 'cardio').reduce((a, e) => a + e.sets.reduce((b, st) => b + st.reps, 0), 0);
    run((s) => logWorkout(s, { date, name: autoName, durationMin: Number(duration) || Math.max(mins, cardioMin), exercises, note: note.trim() || undefined }));
    router.back();
  };

  const list = EXERCISES.filter((e) => (search ? e.name.toLowerCase().includes(search.toLowerCase()) : e.muscle === muscle));
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <Screen title="Training" subtitle={`⏱ ${mm}:${ss}`} right={<Pressable onPress={() => router.back()} hitSlop={12}><Text style={{ color: C.sub, fontSize: 16 }}>Abbrechen</Text></Pressable>}>
      <Field label="NAME (OPTIONAL)" value={name} onChangeText={setName} placeholder="z. B. Push Day" />
      <Label>DATUM</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, marginBottom: 12 }}>
        {[0, -1, -2, -3].map((d) => { const k = addDays(dayKey(), d); return <Chip key={k} label={d === 0 ? 'Heute' : d === -1 ? 'Gestern' : formatDay(k)} active={date === k} onPress={() => setDate(k)} />; })}
      </View>
      <Field label="DAUER" value={duration} onChangeText={setDuration} numeric suffix="min" placeholder={`${mins} (automatisch)`} />

      {T.h2(`Übungen (${items.length})`)}
      {items.map((e, i) => (
        <Card key={i}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ color: C.text, fontWeight: '800', fontSize: 16, flex: 1 }}>{e.name}</Text>
            <Pressable onPress={() => setItems((it) => it.filter((_, a) => a !== i))}><Text style={{ color: C.red, fontWeight: '700' }}>Entfernen</Text></Pressable>
          </Row>
          {e.sets.map((st, j) => (
            <Row key={j} style={{ marginBottom: 8 }}>
              <Text style={{ color: C.dim, width: 46 }}>Satz {j + 1}</Text>
              <View style={[ui.inputWrap, { flex: 1 }]}>
                <TextInput value={st.reps} onChangeText={(v) => updateSet(i, j, 'reps', v)} keyboardType="number-pad" style={ui.input} placeholderTextColor={C.dim} placeholder="0" />
                <Text style={{ color: C.sub }}>{e.muscle === 'cardio' ? 'min' : 'Wdh.'}</Text>
              </View>
              {e.muscle !== 'cardio' ? (
                <View style={[ui.inputWrap, { flex: 1 }]}>
                  <TextInput value={st.weight} onChangeText={(v) => updateSet(i, j, 'weight', v)} keyboardType="decimal-pad" style={ui.input} placeholderTextColor={C.dim} placeholder="0" />
                  <Text style={{ color: C.sub }}>kg</Text>
                </View>
              ) : null}
              <Pressable disabled={e.sets.length < 2} onPress={() => setItems((it) => it.map((x, a) => (a !== i ? x : { ...x, sets: x.sets.filter((_, b) => b !== j) })))}>
                <Text style={{ color: e.sets.length < 2 ? C.border : C.dim, fontSize: 18 }}>✕</Text>
              </Pressable>
            </Row>
          ))}
          <Button small variant="ghost" title="+ Satz" onPress={() => setItems((it) => it.map((x, a) => (a !== i ? x : { ...x, sets: [...x.sets, { ...x.sets[x.sets.length - 1] }] })))} />
        </Card>
      ))}
      <Button variant="subtle" title="+ Übung aus Bibliothek" onPress={() => setPicker(true)} style={{ marginBottom: 12 }} />
      <Field label="NOTIZ" value={note} onChangeText={setNote} multiline placeholder="Wie lief's?" />
      <Button title="Training speichern" icon="✓" onPress={save} disabled={!valid} />
      {!valid && items.length ? <Text style={{ color: C.amber, fontSize: 12, marginTop: 8, textAlign: 'center' }}>Jeder Satz braucht Wiederholungen bzw. Minuten.</Text> : null}

      <Sheet visible={picker} onClose={() => setPicker(false)} title="Trainingsbibliothek">
        <Field value={search} onChangeText={setSearch} placeholder="Übung suchen…" />
        {!search ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {MUSCLES.map((m) => <Chip key={m.key} label={m.name} active={muscle === m.key} onPress={() => setMuscle(m.key)} />)}
          </View>
        ) : null}
        {list.map((e) => (
          <Pressable key={e.id} onPress={() => addExercise(e.id)} style={{ paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.border, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, fontWeight: '600' }}>{e.name}</Text>
            <Text style={{ color: C.dim, fontSize: 12 }}>{MUSCLES.find((m) => m.key === e.muscle)!.name}{e.bodyweight ? ' · Körpergewicht' : ''}</Text>
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}
