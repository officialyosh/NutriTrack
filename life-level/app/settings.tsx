import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { deleteCategory, upsertQuest, uid } from '@/core/engine';
import { ATTRIBUTES } from '@/core/leveling';
import type { AttributeKey, Profile } from '@/core/types';
import { confirm } from '@/components/confirm';
import { Button, Card, Chip, Field, Label, Row, Screen, Stepper, T } from '@/components/ui';
import { exportState } from '@/services/exportData';
import { configureReminder } from '@/services/notifications';
import { run, useGame } from '@/store/useGame';
import { C } from '@/theme';

const COLORS = ['#3B82F6', '#8B5CF6', '#22D3EE', '#4ADE80', '#F59E0B', '#F43F5E', '#F97316'];

export default function Settings() {
  const g = useGame((s) => s.game);
  const patch = useGame((s) => s.patch);
  const pushEvent = useGame((s) => s.pushEvent);
  const p = g.profile;
  const [form, setForm] = useState<Record<string, string>>({
    name: p.name, age: String(p.age), heightCm: String(p.heightCm), targetWeightKg: String(p.targetWeightKg),
    trainingPerWeek: String(p.trainingPerWeek), sleepGoal: String(p.sleepGoal), stepGoal: String(p.stepGoal),
  });
  const [newCat, setNewCat] = useState({ name: '', color: COLORS[0], attribute: 'disziplin' as AttributeKey });
  const [msg, setMsg] = useState('');
  const toast = (m: string) => pushEvent({ type: 'toast', message: m });

  const saveProfile = () => {
    const num = (k: string, min: number, max: number, fb: number) => { const v = Number(form[k]); return v >= min && v <= max ? v : fb; };
    patch((s) => ({ ...s, profile: { ...s.profile,
      name: form.name.trim() || s.profile.name, age: num('age', 5, 120, p.age), heightCm: num('heightCm', 80, 260, p.heightCm),
      targetWeightKg: num('targetWeightKg', 20, 400, p.targetWeightKg), trainingPerWeek: Math.round(num('trainingPerWeek', 1, 7, p.trainingPerWeek)),
      sleepGoal: num('sleepGoal', 3, 14, p.sleepGoal), stepGoal: Math.round(num('stepGoal', 500, 100000, p.stepGoal)) } }));
    toast('Profil gespeichert');
  };

  const setGoal = (k: keyof Profile, v: string) => patch((s) => ({ ...s, profile: { ...s.profile, [k]: v } }));

  return (
    <Screen title="Einstellungen" subtitle="PROFIL & APP" right={<Pressable onPress={() => router.back()}><Text style={{ color: C.cyan, fontWeight: '700' }}>Fertig</Text></Pressable>}>
      {T.h2('Profil')}
      <Card>
        <Field label="BENUTZERNAME" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} />
        <Row><Field style={{ flex: 1 }} label="ALTER" value={form.age} onChangeText={(v) => setForm((f) => ({ ...f, age: v }))} numeric /><Field style={{ flex: 1 }} label="GRÖSSE" value={form.heightCm} onChangeText={(v) => setForm((f) => ({ ...f, heightCm: v }))} numeric suffix="cm" /></Row>
        <Row><Field style={{ flex: 1 }} label="ZIELGEWICHT" value={form.targetWeightKg} onChangeText={(v) => setForm((f) => ({ ...f, targetWeightKg: v }))} numeric suffix="kg" /><Field style={{ flex: 1 }} label="TRAININGS / WOCHE" value={form.trainingPerWeek} onChangeText={(v) => setForm((f) => ({ ...f, trainingPerWeek: v }))} numeric /></Row>
        <Row><Field style={{ flex: 1 }} label="SCHLAFZIEL" value={form.sleepGoal} onChangeText={(v) => setForm((f) => ({ ...f, sleepGoal: v }))} numeric suffix="h" /><Field style={{ flex: 1 }} label="SCHRITTZIEL" value={form.stepGoal} onChangeText={(v) => setForm((f) => ({ ...f, stepGoal: v }))} numeric /></Row>
        <Text style={{ color: C.dim, fontSize: 12, marginBottom: 8 }}>Körpergewicht trägst du im Fitness-Tab ein, Ernährungsziele im Health-Tab (Ziele).</Text>
        <Label>FITNESSZIEL</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }}>
          {(['muskelaufbau', 'abnehmen', 'ausdauer', 'gesundheit'] as const).map((v) => <Chip key={v} label={v[0].toUpperCase() + v.slice(1)} active={p.fitnessGoal === v} onPress={() => setGoal('fitnessGoal', v)} />)}
        </View>
        <Label>ERNÄHRUNGSZIEL</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }}>
          {(['aufbau', 'halten', 'defizit'] as const).map((v) => <Chip key={v} label={v[0].toUpperCase() + v.slice(1)} active={p.nutritionGoal === v} onPress={() => setGoal('nutritionGoal', v)} />)}
        </View>
        <Button title="Profil speichern" onPress={saveProfile} />
      </Card>

      {T.h2('XP-Werte')}
      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>Training (Basis)</Text>
          <Stepper value={g.settings.workoutXp} step={5} min={0} max={500} onChange={(v) => patch((s) => ({ ...s, settings: { ...s.settings, workoutXp: v } }))} format={(v) => `${v} XP`} />
        </Row>
        <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>Aktiver Tag ab</Text>
          <Stepper value={Math.round(g.settings.activeDayThreshold * 100)} step={10} min={10} max={100} onChange={(v) => patch((s) => ({ ...s, settings: { ...s.settings, activeDayThreshold: v / 100 } }))} format={(v) => `${v} %`} />
        </Row>
        {g.quests.filter((q) => q.active).map((q) => (
          <Row key={q.id} style={{ justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: C.border }}>
            <Text style={{ color: C.sub, flex: 1 }} numberOfLines={1}>{q.title}</Text>
            <Stepper value={q.xp} step={5} min={0} max={1000} onChange={(v) => run((s) => upsertQuest(s, { ...q, xp: v }))} format={(v) => `${v}`} />
          </Row>
        ))}
        <Text style={{ color: C.dim, fontSize: 11, marginTop: 8 }}>Änderungen gelten für künftige Erledigungen. Inaktive Quests bearbeitest du im Quest-Tab.</Text>
      </Card>

      {T.h2('Quest-Kategorien')}
      <Card>
        {g.categories.map((c) => (
          <Row key={c.id} style={{ justifyContent: 'space-between', paddingVertical: 8 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.color }} />
            <Text style={{ color: C.text, flex: 1, fontWeight: '700' }}>{c.name}</Text>
            <Text style={{ color: C.dim, fontSize: 12 }}>{ATTRIBUTES.find((a) => a.key === c.attribute)?.name} · {g.quests.filter((q) => q.categoryId === c.id).length} Quests</Text>
            <Pressable disabled={g.categories.length <= 1} onPress={() => confirm('Kategorie löschen?', 'Zugehörige Quests werden einer anderen Kategorie zugeordnet.', () => run((s) => deleteCategory(s, c.id)))} hitSlop={8}>
              <Text style={{ color: C.red, marginLeft: 8 }}>✕</Text>
            </Pressable>
          </Row>
        ))}
        <Field label="NEUE KATEGORIE" value={newCat.name} onChangeText={(v) => setNewCat((n) => ({ ...n, name: v }))} placeholder="z. B. Finanzen" style={{ marginTop: 10 }} />
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          {COLORS.map((col) => <Pressable key={col} onPress={() => setNewCat((n) => ({ ...n, color: col }))} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: col, borderWidth: 3, borderColor: newCat.color === col ? '#fff' : 'transparent' }} />)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {ATTRIBUTES.map((a) => <Chip key={a.key} label={a.name} active={newCat.attribute === a.key} color={a.color} onPress={() => setNewCat((n) => ({ ...n, attribute: a.key }))} />)}
        </View>
        <Button small title="Kategorie hinzufügen" disabled={!newCat.name.trim()} onPress={() => { patch((s) => ({ ...s, categories: [...s.categories, { id: uid(), name: newCat.name.trim(), color: newCat.color, attribute: newCat.attribute }] })); setNewCat((n) => ({ ...n, name: '' })); }} />
      </Card>

      {T.h2('App')}
      <Card>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
          <View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '700' }}>Tägliche Erinnerung</Text><Text style={{ color: C.dim, fontSize: 12 }}>Lokale Benachrichtigung um {g.settings.reminderHour}:00 Uhr</Text></View>
          <Switch value={g.settings.notifications} trackColor={{ true: C.blue, false: C.border }} onValueChange={async (v) => {
            const ok = await configureReminder(v, g.settings.reminderHour);
            if (v && !ok) { toast('Benachrichtigungen nicht erlaubt bzw. im Web nicht verfügbar.'); return; }
            patch((s) => ({ ...s, settings: { ...s.settings, notifications: v } }));
          }} />
        </Row>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>Uhrzeit</Text>
          <Stepper value={g.settings.reminderHour} min={5} max={23} onChange={(v) => { patch((s) => ({ ...s, settings: { ...s.settings, reminderHour: v } })); if (g.settings.notifications) configureReminder(true, v); }} format={(v) => `${v}:00`} />
        </Row>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>Haptisches Feedback</Text>
          <Switch value={g.settings.haptics} trackColor={{ true: C.blue, false: C.border }} onValueChange={(v) => patch((s) => ({ ...s, settings: { ...s.settings, haptics: v } }))} />
        </Row>
        <Row style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
          <View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '700' }}>Dark Mode</Text><Text style={{ color: C.dim, fontSize: 12 }}>LIFE LEVEL ist bewusst als Dark-Mode-Erlebnis gestaltet.</Text></View>
          <Switch value disabled trackColor={{ true: C.blue, false: C.border }} />
        </Row>
      </Card>

      {T.h2('Daten')}
      <Card>
        <Text style={{ color: C.sub, marginBottom: 10 }}>Alle Daten liegen ausschließlich lokal auf deinem Gerät. Keine Anmeldung, kein Abo.</Text>
        <Button variant="subtle" title="Daten exportieren (JSON)" onPress={async () => { try { setMsg(await exportState(g)); } catch (e) { setMsg(`Export fehlgeschlagen: ${String(e)}`); } }} />
        {msg ? <Text style={{ color: C.cyan, fontSize: 12, marginTop: 8 }}>{msg}</Text> : null}
        <Button variant="danger" title="Alle Daten zurücksetzen" style={{ marginTop: 10 }} onPress={() => confirm('Wirklich alles löschen?', 'Level, XP, Quests, Trainings und alle Einträge werden unwiderruflich gelöscht.', () => {
          configureReminder(false, 0);
          useGame.getState().reset();
          router.replace('/onboarding');
        })} />
      </Card>
      <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', marginTop: 6 }}>LIFE LEVEL v1.0 · Apple Health & Cloud-Sync vorbereitet</Text>
    </Screen>
  );
}
