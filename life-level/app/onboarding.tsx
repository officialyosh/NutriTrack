import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { addWeight } from '@/core/engine';
import { dayKey } from '@/core/dates';
import type { Profile } from '@/core/types';
import { Button, Chip, Field, GlowCard, Label, Row, Screen } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C } from '@/theme';

const GOALS: { v: Profile['fitnessGoal']; l: string }[] = [
  { v: 'muskelaufbau', l: '💪 Muskelaufbau' }, { v: 'abnehmen', l: '🔥 Abnehmen' }, { v: 'ausdauer', l: '🫀 Ausdauer' }, { v: 'gesundheit', l: '🌿 Gesundheit' },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: '', age: '25', height: '180', weight: '80', target: '80', train: 3, goal: 'muskelaufbau' as Profile['fitnessGoal'], kcal: '', protein: '' });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  // Startwerte für Ernährungsziele aus Körpergewicht und Ziel (frei anpassbar, keine medizinische Empfehlung).
  const w = Number(f.weight) || 80;
  const sugKcal = Math.round((w * 33 + (f.goal === 'muskelaufbau' ? 300 : f.goal === 'abnehmen' ? -400 : 0)) / 50) * 50;
  const sugProtein = Math.round(w * (f.goal === 'muskelaufbau' ? 2 : 1.6));

  const finish = () => {
    const kcal = Number(f.kcal) || sugKcal;
    const protein = Number(f.protein) || sugProtein;
    useGame.getState().patch((g) => ({
      ...g,
      onboarded: true,
      profile: {
        ...g.profile,
        name: f.name.trim() || 'Held',
        age: Number(f.age) || 25,
        heightCm: Number(f.height) || 180,
        targetWeightKg: Number(f.target) || w,
        trainingPerWeek: f.train,
        fitnessGoal: f.goal,
        nutritionGoal: f.goal === 'muskelaufbau' ? 'aufbau' : f.goal === 'abnehmen' ? 'defizit' : 'halten',
        kcalGoal: kcal,
        proteinGoal: protein,
        fatGoal: Math.round((kcal * 0.27) / 9),
        carbsGoal: Math.max(50, Math.round((kcal - protein * 4 - Math.round((kcal * 0.27) / 9) * 9) / 4)),
      },
    }));
    if (Number(f.weight)) run((s) => addWeight(s, Number(f.weight), dayKey()));
    router.replace('/');
  };

  return (
    <Screen title={step === 0 ? 'LIFE LEVEL' : step === 1 ? 'Dein Körper' : 'Deine Mission'} subtitle={`SETUP ${step + 1} / 3`}>
      {step === 0 ? (
        <>
          <GlowCard>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '800', marginBottom: 8 }}>Dein Leben ist das Spiel.</Text>
            <Text style={{ color: C.sub, lineHeight: 21 }}>
              Erledige Quests, trainiere, schlafe gut und iss bewusst – jede Handlung bringt XP, Coins und Attributpunkte. Steige von Rang E bis SSS auf.
            </Text>
          </GlowCard>
          <Field label="WIE SOLLEN WIR DICH NENNEN?" value={f.name} onChangeText={set('name')} placeholder="Spielername" />
          <Field label="ALTER" value={f.age} onChangeText={set('age')} numeric suffix="Jahre" />
          <Button title="Weiter" onPress={() => setStep(1)} />
        </>
      ) : step === 1 ? (
        <>
          <Row><Field style={{ flex: 1 }} label="GRÖSSE" value={f.height} onChangeText={set('height')} numeric suffix="cm" /><Field style={{ flex: 1 }} label="GEWICHT" value={f.weight} onChangeText={set('weight')} numeric suffix="kg" /></Row>
          <Field label="ZIELGEWICHT" value={f.target} onChangeText={set('target')} numeric suffix="kg" />
          <Label>FITNESSZIEL</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 }}>
            {GOALS.map((g) => <Chip key={g.v} label={g.l} active={f.goal === g.v} onPress={() => setF((p) => ({ ...p, goal: g.v }))} />)}
          </View>
          <Label>TRAININGS PRO WOCHE</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => <Chip key={n} label={`${n}×`} active={f.train === n} onPress={() => setF((p) => ({ ...p, train: n }))} />)}
          </View>
          <Row style={{ marginTop: 8 }}><Button style={{ flex: 1 }} variant="subtle" title="Zurück" onPress={() => setStep(0)} /><Button style={{ flex: 2 }} title="Weiter" onPress={() => setStep(2)} /></Row>
        </>
      ) : (
        <>
          <Text style={{ color: C.sub, marginBottom: 14, lineHeight: 20 }}>Startwerte für deine Ernährungsziele – berechnet aus Gewicht und Ziel. Du kannst sie jederzeit im Profil ändern. Dies ist keine medizinische Empfehlung.</Text>
          <Field label="KALORIENZIEL" value={f.kcal} onChangeText={set('kcal')} numeric placeholder={String(sugKcal)} suffix="kcal" />
          <Field label="PROTEINZIEL" value={f.protein} onChangeText={set('protein')} numeric placeholder={String(sugProtein)} suffix="g" />
          <Row style={{ marginTop: 8 }}><Button style={{ flex: 1 }} variant="subtle" title="Zurück" onPress={() => setStep(1)} /><Button style={{ flex: 2 }} title="Abenteuer starten ⚡" onPress={finish} /></Row>
        </>
      )}
    </Screen>
  );
}
