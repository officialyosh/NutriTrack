import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ACHIEVEMENTS } from '@/core/achievements';
import { formatDay, dayKey } from '@/core/dates';
import { Card, ProgressBar, Row, Screen } from '@/components/ui';
import { useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';

export default function Achievements() {
  const g = useGame((s) => s.game);
  const sorted = [...ACHIEVEMENTS].sort((a, b) => Number(!!g.achievements[b.id]) - Number(!!g.achievements[a.id]));
  return (
    <Screen title="Erfolge" subtitle={`${Object.keys(g.achievements).length} / ${ACHIEVEMENTS.length} FREIGESCHALTET`} right={<Pressable onPress={() => router.back()}><Text style={{ color: C.cyan, fontWeight: '700' }}>Fertig</Text></Pressable>}>
      {sorted.map((a) => {
        const at = g.achievements[a.id];
        const [cur, goal] = a.progress(g);
        return (
          <Card key={a.id} accent={at ? C.amber : undefined} style={{ opacity: at ? 1 : 0.75 }}>
            <Row gap={14}>
              <View style={{ width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: at ? C.amber + '22' : C.surface, borderWidth: 1, borderColor: at ? C.amber : C.border }}>
                <Text style={{ fontSize: 26, opacity: at ? 1 : 0.35 }}>{a.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ color: at ? C.amber : C.text, fontWeight: '900', letterSpacing: 1 }}>{a.title}</Text>
                  <Text style={{ color: C.cyan, fontSize: 12, fontWeight: '700' }}>+{a.xp} XP{a.coins ? ` · ${a.coins}◉` : ''}</Text>
                </Row>
                <Text style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>{a.description}</Text>
                {at ? (
                  <Text style={{ color: C.green, fontSize: 12, marginTop: 6, fontWeight: '700' }}>✓ Freigeschaltet am {formatDay(dayKey(new Date(at)))}</Text>
                ) : (
                  <View style={{ marginTop: 8 }}>
                    <ProgressBar value={cur / goal} height={5} />
                    <Text style={{ color: C.dim, fontSize: 11, marginTop: 3 }}>🔒 {fmt(Math.min(cur, goal))} / {fmt(goal)}</Text>
                  </View>
                )}
              </View>
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
