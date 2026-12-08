import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { INTERVAL_LABEL } from '@/core/defaults';
import { upsertQuest } from '@/core/engine';
import type { QuestInterval } from '@/core/types';
import { QuestCard } from '@/components/QuestCard';
import { Button, Card, Chip, Empty, Row, Screen, Segmented, T } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C } from '@/theme';

type Filter = QuestInterval | 'all';

export default function Quests() {
  const g = useGame((s) => s.game);
  const [filter, setFilter] = useState<Filter>('daily');
  const [cat, setCat] = useState<string | null>(null);
  const match = (q: (typeof g.quests)[number]) => (filter === 'all' || q.interval === filter) && (!cat || q.categoryId === cat);
  const active = g.quests.filter((q) => q.active && match(q));
  const inactive = g.quests.filter((q) => !q.active && match(q));
  const edit = (id?: string) => router.push(id ? { pathname: '/quest-edit', params: { id } } : { pathname: '/quest-edit', params: { interval: filter === 'all' ? 'daily' : filter } });

  return (
    <Screen title="Quests" subtitle="AUFGABEN & HERAUSFORDERUNGEN" right={<Pressable onPress={() => edit()}><Text style={{ color: C.cyan, fontWeight: '800', fontSize: 16 }}>+ Neu</Text></Pressable>}>
      <Segmented value={filter} onChange={setFilter} options={[{ value: 'daily', label: 'Täglich' }, { value: 'weekly', label: 'Woche' }, { value: 'monthly', label: 'Monat' }, { value: 'once', label: 'Eigene' }, { value: 'all', label: 'Alle' }]} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
        <Chip label="Alle Kategorien" active={!cat} onPress={() => setCat(null)} />
        {g.categories.map((c) => <Chip key={c.id} label={c.name} color={c.color} active={cat === c.id} onPress={() => setCat(cat === c.id ? null : c.id)} />)}
      </View>

      {T.h2(`Aktiv (${active.length})`)}
      {active.length ? active.map((q) => <QuestCard key={q.id} quest={q} onEdit={() => edit(q.id)} />) : <Empty text={filter === 'once' ? 'Erstelle eigene einmalige Quests – z. B. „Erster 5-km-Lauf“.' : 'Keine aktiven Quests in dieser Ansicht.'} />}
      <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', marginBottom: 10 }}>Lang drücken zum Bearbeiten · ⚙︎-Quests erfüllen sich durch deine erfassten Daten</Text>
      <Button variant="subtle" title="+ Eigene Quest erstellen" onPress={() => edit()} style={{ marginBottom: 10 }} />

      {inactive.length ? T.h2(`Verfügbar (${inactive.length})`) : null}
      {inactive.map((q) => (
        <Card key={q.id}>
          <Row>
            <Pressable style={{ flex: 1 }} onPress={() => edit(q.id)}>
              <Text style={{ color: C.text, fontWeight: '700' }}>{q.title}</Text>
              <Text style={{ color: C.dim, fontSize: 12 }}>{INTERVAL_LABEL[q.interval]} · +{q.xp} XP · {g.categories.find((c) => c.id === q.categoryId)?.name}</Text>
            </Pressable>
            <Switch value={false} onValueChange={() => { run((s) => upsertQuest(s, { ...q, active: true })); }} trackColor={{ true: C.blue, false: C.border }} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
