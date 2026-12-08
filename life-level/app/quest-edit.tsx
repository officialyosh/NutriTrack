import React, { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { DIFFICULTY, INTERVAL_LABEL } from '@/core/defaults';
import { deleteQuest, uid, upsertQuest } from '@/core/engine';
import { ATTRIBUTES } from '@/core/leveling';
import type { AttributeKey, Difficulty, Quest, QuestInterval } from '@/core/types';
import { confirm } from '@/components/confirm';
import { Button, Card, Chip, Field, Label, Row, Screen } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C } from '@/theme';

const XP_BY_DIFF: Record<Difficulty, number> = { leicht: 10, mittel: 20, schwer: 40, episch: 100 };

export default function QuestEdit() {
  const params = useLocalSearchParams<{ id?: string; interval?: QuestInterval }>();
  const g = useGame((s) => s.game);
  const existing = g.quests.find((q) => q.id === params.id);
  const [q, setQ] = useState<Quest>(() => existing ?? {
    id: uid(), title: '', description: '', categoryId: g.categories[0]?.id ?? 'disziplin', xp: 20, coins: 4, difficulty: 'mittel',
    interval: params.interval ?? 'daily', attributes: [g.categories[0]?.attribute ?? 'disziplin'], active: true, createdAt: new Date().toISOString(),
  });
  const [xp, setXp] = useState(String(q.xp));
  const [coins, setCoins] = useState(String(q.coins));
  const set = <K extends keyof Quest>(k: K, v: Quest[K]) => setQ((x) => ({ ...x, [k]: v }));
  const toggleAttr = (a: AttributeKey) => set('attributes', q.attributes.includes(a) ? q.attributes.filter((x) => x !== a) : [...q.attributes, a]);

  const save = () => {
    if (!q.title.trim()) return;
    run((s) => upsertQuest(s, { ...q, title: q.title.trim(), xp: Math.max(0, Math.round(Number(xp) || 0)), coins: Math.max(0, Math.round(Number(coins) || 0)) }));
    router.back();
  };

  return (
    <Screen title={existing ? 'Quest bearbeiten' : 'Neue Quest'} subtitle="QUEST-EDITOR">
      <Field label="NAME" value={q.title} onChangeText={(v) => set('title', v)} placeholder="z. B. Kalt duschen" />
      <Field label="BESCHREIBUNG" value={q.description} onChangeText={(v) => set('description', v)} multiline placeholder="Was genau ist zu tun?" />

      <Label>KATEGORIE</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 }}>
        {g.categories.map((c) => <Chip key={c.id} label={c.name} color={c.color} active={q.categoryId === c.id} onPress={() => setQ((x) => ({ ...x, categoryId: c.id, attributes: existing ? x.attributes : [c.attribute] }))} />)}
      </View>

      <Label>WIEDERHOLUNG</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 }}>
        {(Object.keys(INTERVAL_LABEL) as QuestInterval[]).map((i) => <Chip key={i} label={INTERVAL_LABEL[i]} active={q.interval === i} onPress={() => set('interval', i)} />)}
      </View>

      <Label>SCHWIERIGKEIT</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 }}>
        {(Object.keys(DIFFICULTY) as Difficulty[]).map((d) => (
          <Chip key={d} label={DIFFICULTY[d].label} color={DIFFICULTY[d].color} active={q.difficulty === d}
            onPress={() => { set('difficulty', d); if (!existing) { setXp(String(XP_BY_DIFF[d])); setCoins(String(Math.round(XP_BY_DIFF[d] / 5))); } }} />
        ))}
      </View>

      <Row>
        <Field style={{ flex: 1 }} label="XP-BELOHNUNG" value={xp} onChangeText={setXp} numeric suffix="XP" />
        <Field style={{ flex: 1 }} label="COINS (OPTIONAL)" value={coins} onChangeText={setCoins} numeric suffix="◉" />
      </Row>

      <Label>STÄRKT ATTRIBUTE</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 }}>
        {ATTRIBUTES.filter((a) => a.key !== 'konsistenz').map((a) => <Chip key={a.key} label={`${a.icon} ${a.name}`} color={a.color} active={q.attributes.includes(a.key)} onPress={() => toggleAttr(a.key)} />)}
      </View>
      <Text style={{ color: C.dim, fontSize: 12, marginBottom: 12 }}>Die Quest-XP werden auf die gewählten Attribute verteilt. Jede Quest gibt zusätzlich +5 KONSISTENZ.</Text>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>Quest aktiv</Text>
          <Switch value={q.active} onValueChange={(v) => set('active', v)} trackColor={{ true: C.blue, false: C.border }} />
        </Row>
        {q.auto ? (
          <Row style={{ justifyContent: 'space-between', marginTop: 12 }}>
            <View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '700' }}>Automatisch erkennen ⚙︎</Text><Text style={{ color: C.dim, fontSize: 12 }}>Wird über deine erfassten Daten erfüllt. Aus = manuell abhaken.</Text></View>
            <Switch value onValueChange={() => set('auto', undefined)} trackColor={{ true: C.blue, false: C.border }} />
          </Row>
        ) : null}
      </Card>

      <Button title="Speichern" onPress={save} disabled={!q.title.trim()} style={{ marginTop: 6 }} />
      <Button variant="subtle" title="Abbrechen" onPress={() => router.back()} style={{ marginTop: 10 }} />
      {existing ? (
        <Button variant="danger" title="Quest löschen" style={{ marginTop: 10 }}
          onPress={() => confirm('Quest löschen?', 'Bereits verdiente XP bleiben erhalten.', () => { run((s) => deleteQuest(s, q.id)); router.back(); })} />
      ) : null}
    </Screen>
  );
}
