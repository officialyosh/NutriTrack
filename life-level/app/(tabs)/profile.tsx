import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ACHIEVEMENTS } from '@/core/achievements';
import { addDays, dayKey } from '@/core/dates';
import { applyStreakFreeze } from '@/core/engine';
import { ATTRIBUTES, attributeLevel, levelFromXp, rankForLevel } from '@/core/leveling';
import { attributeStats } from '@/core/stats';
import { STREAK_TYPES, allStreaks } from '@/core/streaks';
import { Avatar } from '@/components/Avatar';
import { Button, Card, GlowCard, ProgressBar, Row, Screen, Sheet, Stat, T } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';

export default function Profile() {
  const g = useGame((s) => s.game);
  const [attr, setAttr] = useState<string | null>(null);
  const lvl = levelFromXp(g.totalXp);
  const rank = rankForLevel(lvl.level);
  const streaks = allStreaks(g);
  const aStats = useMemo(() => attributeStats(g), [g]);
  const unlocked = Object.keys(g.achievements).length;
  const yesterday = addDays(dayKey(), -1);
  const canFreeze = g.inventory.streakFreezes > 0 && !g.activeDays.includes(yesterday) && !g.inventory.frozenDays.includes(yesterday) && streaks.quests.current === 0 && g.activeDays.includes(addDays(dayKey(), -2));
  const selected = ATTRIBUTES.find((a) => a.key === attr);

  return (
    <Screen title="Profil" subtitle="CHARAKTER" right={<Pressable onPress={() => router.push('/settings')}><Text style={{ color: C.cyan, fontWeight: '700' }}>Einstellungen</Text></Pressable>}>
      <GlowCard>
        <Row gap={16}>
          <Avatar size={78} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '900' }}>{g.profile.name || 'Held'}</Text>
            <Text style={{ color: rank.color, fontWeight: '800', letterSpacing: 1.5, marginTop: 2 }}>LEVEL {lvl.level} · {rank.id}-RANG</Text>
            <ProgressBar value={lvl.progress} style={{ marginTop: 10 }} />
            <Text style={{ color: C.dim, fontSize: 12, marginTop: 4 }}>{fmt(lvl.xpInLevel)} / {fmt(lvl.xpNeeded)} XP · ◉ {fmt(g.coins)}</Text>
          </View>
        </Row>
      </GlowCard>

      <Row style={{ marginBottom: 12 }}>
        <Button style={{ flex: 1 }} small variant="subtle" title="📊 Stats" onPress={() => router.push('/stats')} />
        <Button style={{ flex: 1 }} small variant="subtle" title="🏆 Erfolge" onPress={() => router.push('/achievements')} />
        <Button style={{ flex: 1 }} small variant="subtle" title="🛒 Shop" onPress={() => router.push('/shop')} />
      </Row>

      {T.h2('Attribute')}
      <Card>
        {ATTRIBUTES.map((a) => {
          const al = attributeLevel(g.attributeXp[a.key]);
          return (
            <Pressable key={a.key} onPress={() => setAttr(a.key)} style={{ marginBottom: 14 }}>
              <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={{ color: C.text, fontWeight: '800', letterSpacing: 1 }}>{a.icon}  {a.name}</Text>
                <Text style={{ color: a.color, fontWeight: '900' }}>LV {al.level}</Text>
              </Row>
              <ProgressBar value={al.progress} color={a.color} color2={a.color + 'AA'} height={7} />
              <Text style={{ color: C.dim, fontSize: 11, marginTop: 3 }}>{fmt(al.xpInLevel)} / {fmt(al.xpNeeded)} XP · gesamt {fmt(g.attributeXp[a.key])}</Text>
            </Pressable>
          );
        })}
        <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center' }}>Tippe auf ein Attribut für Details</Text>
      </Card>

      {T.h2('Serien')}
      <Card>
        {STREAK_TYPES.map((t) => (
          <Row key={t.id} style={{ paddingVertical: 8, justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '700' }}>{t.icon} {t.label}</Text><Text style={{ color: C.dim, fontSize: 11 }}>{t.desc}</Text></View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: C.orange, fontWeight: '900', fontSize: 18 }}>{streaks[t.id].current}</Text>
              <Text style={{ color: C.dim, fontSize: 11 }}>Rekord {streaks[t.id].best}</Text>
            </View>
          </Row>
        ))}
        <Text style={{ color: C.dim, fontSize: 11, marginTop: 6 }}>Ein verpasster Tag beendet nur die aktuelle Serie – Level, XP, Attribute und Rekorde bleiben für immer.</Text>
        <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <Text style={{ color: C.sub }}>🧊 Streak-Schutz: {g.inventory.streakFreezes}</Text>
          {canFreeze ? <Button small title="Gestern schützen" onPress={() => run((s) => applyStreakFreeze(s))} /> : <Button small variant="ghost" title="Im Shop kaufen" onPress={() => router.push('/shop')} />}
        </Row>
      </Card>

      {T.h2(`Erfolge · ${unlocked}/${ACHIEVEMENTS.length}`, <Pressable onPress={() => router.push('/achievements')}><Text style={{ color: C.cyan, fontWeight: '700' }}>Alle</Text></Pressable>)}
      <Card onPress={() => router.push('/achievements')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {ACHIEVEMENTS.slice(0, 12).map((a) => (
            <View key={a.id} style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: g.achievements[a.id] ? C.amber + '22' : C.surface, borderWidth: 1, borderColor: g.achievements[a.id] ? C.amber : C.border, opacity: g.achievements[a.id] ? 1 : 0.4 }}>
              <Text style={{ fontSize: 20 }}>{g.achievements[a.id] ? a.icon : '🔒'}</Text>
            </View>
          ))}
        </View>
      </Card>

      {T.h2('Kurzübersicht')}
      <Card>
        <Row><Stat label="Gesamt-XP" value={fmt(g.totalXp)} /><Stat label="Quests" value={fmt(g.completions.length)} /><Stat label="Trainings" value={fmt(g.workouts.length)} /></Row>
        <Row style={{ marginTop: 12 }}><Stat label="Aktive Tage" value={fmt(g.activeDays.length)} /><Stat label="Alter" value={`${g.profile.age}`} /><Stat label="Größe" value={`${g.profile.heightCm} cm`} /></Row>
      </Card>

      <Sheet visible={!!selected} onClose={() => setAttr(null)} title={selected ? `${selected.icon} ${selected.name}` : ''}>
        {selected ? (() => {
          const al = attributeLevel(g.attributeXp[selected.key]);
          const st = aStats[selected.key];
          const sources = Object.entries(st?.sources ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
          return (
            <>
              <Text style={{ color: C.sub, marginBottom: 12 }}>Wird verbessert durch: {selected.desc}</Text>
              <Row><Stat label="Level" value={String(al.level)} color={selected.color} /><Stat label="XP gesamt" value={fmt(g.attributeXp[selected.key])} /><Stat label="Buchungen" value={fmt(st?.quests ?? 0)} /></Row>
              <ProgressBar value={al.progress} color={selected.color} color2={selected.color + 'AA'} style={{ marginVertical: 14 }} />
              <Text style={{ color: C.text, fontWeight: '800', marginBottom: 8 }}>Woher deine XP kommen</Text>
              {sources.length ? sources.map(([label, v]) => (
                <Row key={label} style={{ justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border }}>
                  <Text style={{ color: C.sub, flex: 1 }} numberOfLines={1}>{label}</Text><Text style={{ color: selected.color, fontWeight: '800' }}>+{fmt(v)}</Text>
                </Row>
              )) : <Text style={{ color: C.dim }}>Noch keine XP in diesem Attribut.</Text>}
            </>
          );
        })() : null}
      </Sheet>
    </Screen>
  );
}
