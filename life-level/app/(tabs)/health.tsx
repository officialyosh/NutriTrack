import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { addDays, dayKey, formatDay, lastNDays, weekdayShort } from '@/core/dates';
import { addMeal, deleteMeal, healthOf, nutritionTotals, updateHealth } from '@/core/engine';
import type { Meal, Profile } from '@/core/types';
import { BarChart } from '@/components/charts';
import { Button, Card, Chip, Empty, Field, Label, ProgressBar, Rating, Ring, Row, Screen, Segmented, Sheet, Stat, Stepper, T } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';

const MEAL_TYPES: { v: Meal['type']; l: string }[] = [
  { v: 'fruehstueck', l: 'Frühstück' }, { v: 'mittag', l: 'Mittagessen' }, { v: 'abend', l: 'Abendessen' }, { v: 'snack', l: 'Snack' },
];

export default function Health() {
  const g = useGame((s) => s.game);
  const patch = useGame((s) => s.patch);
  const [tab, setTab] = useState<'food' | 'body'>('food');
  const [day, setDay] = useState(dayKey());
  const [mealOpen, setMealOpen] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [meal, setMeal] = useState({ name: '', type: 'mittag' as Meal['type'], kcal: '', protein: '', carbs: '', fat: '' });
  const [goals, setGoals] = useState<Record<string, string>>({});
  const [steps, setSteps] = useState('');

  const p = g.profile;
  const h = healthOf(g, day);
  const n = nutritionTotals(g, day);
  const meals = g.meals.filter((m) => m.date === day);
  const week = lastNDays(7, dayKey());
  const upd = (patchH: Parameters<typeof updateHealth>[2]) => run((s) => updateHealth(s, day, patchH));

  const saveMeal = () => {
    const kcal = Number(meal.kcal);
    if (!meal.name.trim() || !(kcal >= 0)) return;
    run((s) => addMeal(s, { date: day, name: meal.name.trim(), type: meal.type, kcal, protein: Number(meal.protein) || 0, carbs: Number(meal.carbs) || 0, fat: Number(meal.fat) || 0 }));
    setMeal({ name: '', type: meal.type, kcal: '', protein: '', carbs: '', fat: '' });
    setMealOpen(false);
  };

  const openGoals = () => {
    setGoals({ kcalGoal: String(p.kcalGoal), proteinGoal: String(p.proteinGoal), carbsGoal: String(p.carbsGoal), fatGoal: String(p.fatGoal), waterGoalMl: String(p.waterGoalMl), sleepGoal: String(p.sleepGoal), stepGoal: String(p.stepGoal) });
    setGoalsOpen(true);
  };
  const saveGoals = () => {
    const next: Partial<Profile> = {};
    for (const [k, v] of Object.entries(goals)) if (Number(v) > 0) (next as Record<string, number>)[k] = Number(v);
    patch((s) => ({ ...s, profile: { ...s.profile, ...next } }));
    run((s) => updateHealth(s, dayKey(), {})); // Auto-Quests mit neuen Zielen neu bewerten
    setGoalsOpen(false);
  };

  const macro = (label: string, cur: number, goal: number, c1: string, c2: string) => (
    <View style={{ marginBottom: 12 }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
        <Text style={{ color: C.sub, fontWeight: '700' }}>{label}</Text>
        <Text style={{ color: C.text, fontWeight: '700' }}>{fmt(cur)} / {fmt(goal)} g</Text>
      </Row>
      <ProgressBar value={cur / goal} color={c1} color2={c2} />
    </View>
  );

  return (
    <Screen title="Health" subtitle="ERNÄHRUNG · SCHLAF · REGENERATION" right={<Pressable onPress={openGoals}><Text style={{ color: C.cyan, fontWeight: '700' }}>Ziele</Text></Pressable>}>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'food', label: 'Ernährung & Wasser' }, { value: 'body', label: 'Schlaf & Wohlbefinden' }]} />
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 14 }}>
        {[0, -1, -2].map((d) => { const k = addDays(dayKey(), d); return <Chip key={k} label={d === 0 ? 'Heute' : d === -1 ? 'Gestern' : formatDay(k)} active={day === k} onPress={() => setDay(k)} />; })}
      </View>

      {tab === 'food' ? (
        <>
          <Card>
            <Row gap={16}>
              <Ring value={n.kcal / p.kcalGoal} size={110} stroke={11} color={C.amber} color2={C.red}>
                <Text style={{ color: C.text, fontSize: 22, fontWeight: '900' }}>{fmt(n.kcal)}</Text>
                <Text style={{ color: C.dim, fontSize: 11 }}>/ {fmt(p.kcalGoal)} kcal</Text>
              </Ring>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.sub, fontSize: 12 }}>{n.kcal <= p.kcalGoal ? 'Verbleibend' : 'Über dem Ziel'}</Text>
                <Text style={{ color: n.kcal <= p.kcalGoal ? C.green : C.red, fontSize: 24, fontWeight: '900' }}>{fmt(Math.abs(p.kcalGoal - n.kcal))} kcal</Text>
                <Text style={{ color: C.dim, fontSize: 12, marginTop: 4 }}>{meals.length} Mahlzeiten erfasst</Text>
              </View>
            </Row>
            <View style={{ marginTop: 16 }}>
              {macro('Protein', n.protein, p.proteinGoal, C.red, C.amber)}
              {macro('Kohlenhydrate', n.carbs, p.carbsGoal, C.blue, C.cyan)}
              {macro('Fett', n.fat, p.fatGoal, C.violet, C.blue)}
            </View>
          </Card>

          <Card accent={C.cyan}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View>
                <Label>💧 WASSER</Label>
                <Text style={{ color: C.text, fontSize: 24, fontWeight: '900', marginTop: 4 }}>{fmt(h.waterMl / 1000, 2)} / {fmt(p.waterGoalMl / 1000, 1)} L</Text>
              </View>
              <Ring value={h.waterMl / p.waterGoalMl} size={58} stroke={7} color={C.cyan} color2={C.blue}><Text style={{ color: C.text, fontSize: 12, fontWeight: '800' }}>{Math.round((h.waterMl / p.waterGoalMl) * 100)}%</Text></Ring>
            </Row>
            <Row style={{ marginTop: 12 }}>
              <Button small variant="subtle" title="−250" onPress={() => upd({ waterMl: h.waterMl - 250 })} />
              <Button small style={{ flex: 1 }} title="+250 ml" onPress={() => upd({ waterMl: h.waterMl + 250 })} />
              <Button small style={{ flex: 1 }} title="+500 ml" onPress={() => upd({ waterMl: h.waterMl + 500 })} />
            </Row>
          </Card>

          {T.h2('Mahlzeiten', <Pressable onPress={() => setMealOpen(true)}><Text style={{ color: C.cyan, fontWeight: '800' }}>+ Hinzufügen</Text></Pressable>)}
          {MEAL_TYPES.map((t) => {
            const list = meals.filter((m) => m.type === t.v);
            if (!list.length) return null;
            return (
              <Card key={t.v}>
                <Text style={{ color: C.sub, fontWeight: '800', marginBottom: 6 }}>{t.l} · {fmt(list.reduce((a, m) => a + m.kcal, 0))} kcal</Text>
                {list.map((m) => (
                  <Row key={m.id} style={{ paddingVertical: 6, justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: C.text, fontWeight: '600' }}>{m.name}</Text>
                      <Text style={{ color: C.dim, fontSize: 12 }}>{fmt(m.kcal)} kcal · P {fmt(m.protein)} · K {fmt(m.carbs)} · F {fmt(m.fat)}</Text>
                    </View>
                    <Pressable hitSlop={10} onPress={() => run((s) => deleteMeal(s, m.id))}><Text style={{ color: C.dim, fontSize: 16 }}>✕</Text></Pressable>
                  </Row>
                ))}
              </Card>
            );
          })}
          {!meals.length ? <Card><Empty text="Noch keine Mahlzeit für diesen Tag erfasst." /><Button title="Mahlzeit eintragen" onPress={() => setMealOpen(true)} /></Card> : null}

          {T.h2('Wochenübersicht · Kalorien')}
          <Card>
            <BarChart data={week.map((d) => ({ label: weekdayShort(d), value: nutritionTotals(g, d).kcal }))} goal={p.kcalGoal} color={C.amber} color2={C.red} unit=" kcal" />
            <Text style={{ color: C.dim, fontSize: 11, marginTop: 4 }}>Gestrichelt: dein Kalorienziel</Text>
          </Card>
          {T.h2('Wochenübersicht · Protein')}
          <Card><BarChart data={week.map((d) => ({ label: weekdayShort(d), value: nutritionTotals(g, d).protein }))} goal={p.proteinGoal} color={C.red} color2={C.violet} unit=" g" /></Card>
        </>
      ) : (
        <>
          <Card accent={C.violet}>
            <Label>🌙 SCHLAF</Label>
            <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
              <Text style={{ color: C.text, fontSize: 24, fontWeight: '900' }}>{fmt(h.sleepHours, 1)} h <Text style={{ color: C.dim, fontSize: 14 }}>/ {p.sleepGoal} h</Text></Text>
              <Stepper value={h.sleepHours} step={0.5} max={24} onChange={(v) => upd({ sleepHours: v })} format={(v) => `${fmt(v, 1)} h`} />
            </Row>
            <Text style={{ color: C.sub, marginTop: 14, marginBottom: 8, fontWeight: '600' }}>Schlafqualität (subjektiv)</Text>
            <Rating value={h.sleepQuality} onChange={(v) => upd({ sleepQuality: v })} labels={['schlecht', 'super']} />
          </Card>

          <Card accent={C.green}>
            <Label>👟 SCHRITTE</Label>
            <Text style={{ color: C.text, fontSize: 24, fontWeight: '900', marginTop: 6 }}>{fmt(h.steps)} <Text style={{ color: C.dim, fontSize: 14 }}>/ {fmt(p.stepGoal)}</Text></Text>
            <ProgressBar value={h.steps / p.stepGoal} color={C.green} color2={C.cyan} style={{ marginVertical: 10 }} />
            <Row style={{ alignItems: 'flex-end' }}>
              <Field style={{ flex: 1, marginBottom: 0 }} value={steps} onChangeText={setSteps} numeric placeholder="Schrittzahl eingeben" />
              <Button small title="Setzen" disabled={!steps} onPress={() => { upd({ steps: Number(steps) }); setSteps(''); }} />
              <Button small variant="subtle" title="+1.000" onPress={() => upd({ steps: h.steps + 1000 })} />
            </Row>
            <Text style={{ color: C.dim, fontSize: 11, marginTop: 8 }}>Apple-Health-Anbindung ist vorbereitet – aktuell manuelle Eingabe.</Text>
          </Card>

          <Card>
            <Label>WOHLBEFINDEN</Label>
            <Text style={{ color: C.sub, marginTop: 12, marginBottom: 8, fontWeight: '600' }}>Stimmung</Text>
            <Rating value={h.mood} onChange={(v) => upd({ mood: v })} labels={['mies', 'top']} color={C.green} />
            <Text style={{ color: C.sub, marginTop: 14, marginBottom: 8, fontWeight: '600' }}>Energielevel</Text>
            <Rating value={h.energy} onChange={(v) => upd({ energy: v })} labels={['leer', 'voll']} color={C.amber} />
            <Text style={{ color: C.sub, marginTop: 14, marginBottom: 8, fontWeight: '600' }}>Stresslevel</Text>
            <Rating value={h.stress} onChange={(v) => upd({ stress: v })} labels={['entspannt', 'hoch']} color={C.red} />
            <Row style={{ justifyContent: 'space-between', marginTop: 16 }}>
              <View><Text style={{ color: C.text, fontWeight: '700' }}>Ruhe- / Regenerationstag</Text><Text style={{ color: C.dim, fontSize: 12 }}>Bewusste Pause vom Training</Text></View>
              <Switch value={h.restDay} onValueChange={(v) => { upd({ restDay: v }); }} trackColor={{ true: C.violet, false: C.border }} />
            </Row>
          </Card>

          {T.h2('Diese Woche')}
          <Card>
            {(() => {
              const hs = week.map((d) => healthOf(g, d));
              const sl = hs.filter((x) => x.sleepHours > 0), st = hs.filter((x) => x.steps > 0), mo = hs.filter((x) => x.mood > 0), sr = hs.filter((x) => x.stress > 0);
              const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
              return (
                <>
                  <Row>
                    <Stat label="Ø Schlaf" value={sl.length ? `${fmt(avg(sl.map((x) => x.sleepHours)), 1)} h` : '–'} />
                    <Stat label="Ø Schritte" value={st.length ? fmt(avg(st.map((x) => x.steps))) : '–'} />
                    <Stat label="Ruhetage" value={String(hs.filter((x) => x.restDay).length)} />
                  </Row>
                  <Row style={{ marginTop: 12 }}>
                    <Stat label="Ø Stimmung" value={mo.length ? fmt(avg(mo.map((x) => x.mood)), 1) : '–'} />
                    <Stat label="Ø Stress" value={sr.length ? fmt(avg(sr.map((x) => x.stress)), 1) : '–'} />
                    <Stat label="Wasserziel" value={`${hs.filter((x) => x.waterMl >= p.waterGoalMl).length}/7`} />
                  </Row>
                </>
              );
            })()}
          </Card>
          <Card><Text style={{ color: C.sub, fontWeight: '700', marginBottom: 6 }}>Schlaf (h)</Text><BarChart data={week.map((d) => ({ label: weekdayShort(d), value: healthOf(g, d).sleepHours }))} goal={p.sleepGoal} color={C.violet} color2={C.blue} unit=" h" /></Card>
          <Card><Text style={{ color: C.sub, fontWeight: '700', marginBottom: 6 }}>Schritte</Text><BarChart data={week.map((d) => ({ label: weekdayShort(d), value: healthOf(g, d).steps }))} goal={p.stepGoal} color={C.green} color2={C.cyan} /></Card>
          <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', marginTop: 4 }}>LIFE LEVEL stellt keine medizinischen Diagnosen. Alle Werte dienen nur deiner persönlichen Motivation.</Text>
        </>
      )}

      <Sheet visible={mealOpen} onClose={() => setMealOpen(false)} title="Mahlzeit eintragen">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {MEAL_TYPES.map((t) => <Chip key={t.v} label={t.l} active={meal.type === t.v} onPress={() => setMeal((m) => ({ ...m, type: t.v }))} />)}
        </View>
        <Field label="NAME" value={meal.name} onChangeText={(v) => setMeal((m) => ({ ...m, name: v }))} placeholder="z. B. Hähnchen mit Reis" />
        <Row><Field style={{ flex: 1 }} label="KALORIEN" value={meal.kcal} onChangeText={(v) => setMeal((m) => ({ ...m, kcal: v }))} numeric suffix="kcal" /><Field style={{ flex: 1 }} label="PROTEIN" value={meal.protein} onChangeText={(v) => setMeal((m) => ({ ...m, protein: v }))} numeric suffix="g" /></Row>
        <Row><Field style={{ flex: 1 }} label="KOHLENHYDRATE" value={meal.carbs} onChangeText={(v) => setMeal((m) => ({ ...m, carbs: v }))} numeric suffix="g" /><Field style={{ flex: 1 }} label="FETT" value={meal.fat} onChangeText={(v) => setMeal((m) => ({ ...m, fat: v }))} numeric suffix="g" /></Row>
        <Button title="Speichern" onPress={saveMeal} disabled={!meal.name.trim() || meal.kcal === ''} />
      </Sheet>

      <Sheet visible={goalsOpen} onClose={() => setGoalsOpen(false)} title="Ziele anpassen">
        {([['kcalGoal', 'KALORIEN', 'kcal'], ['proteinGoal', 'PROTEIN', 'g'], ['carbsGoal', 'KOHLENHYDRATE', 'g'], ['fatGoal', 'FETT', 'g'], ['waterGoalMl', 'WASSER', 'ml'], ['sleepGoal', 'SCHLAF', 'h'], ['stepGoal', 'SCHRITTE', '']] as const).map(([k, l, u]) => (
          <Field key={k} label={l} value={goals[k] ?? ''} onChangeText={(v) => setGoals((x) => ({ ...x, [k]: v }))} numeric suffix={u} />
        ))}
        <Button title="Ziele speichern" onPress={saveGoals} />
      </Sheet>
    </Screen>
  );
}
