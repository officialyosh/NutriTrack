import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { dailyProgress, healthOf, nutritionTotals, updateHealth } from '@/core/engine';
import { dayKey, formatDay } from '@/core/dates';
import { levelFromXp, nextRank, rankForLevel } from '@/core/leveling';
import { shopItem } from '@/core/shop';
import { allStreaks } from '@/core/streaks';
import { QuestCard } from '@/components/QuestCard';
import { Avatar } from '@/components/Avatar';
import { Card, Empty, GlowCard, ProgressBar, Ring, Row, Screen, T } from '@/components/ui';
import { run, useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';

const greeting = () => {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
};

export default function Home() {
  const g = useGame((s) => s.game);
  const today = dayKey();
  const lvl = levelFromXp(g.totalXp);
  const rank = rankForLevel(lvl.level);
  const nr = nextRank(lvl.level);
  const prog = dailyProgress(g, today);
  const streaks = allStreaks(g, today);
  const h = healthOf(g, today);
  const n = nutritionTotals(g, today);
  const p = g.profile;
  const daily = g.quests.filter((q) => q.active && q.interval === 'daily');
  const other = g.quests.filter((q) => q.active && (q.interval === 'weekly' || q.interval === 'monthly'));
  const trainedToday = g.workouts.some((w) => w.date === today);

  return (
    <Screen>
      <Row style={{ marginTop: 6, marginBottom: 16 }}>
        <Pressable onPress={() => router.push('/shop')}><Avatar size={52} /></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.sub, fontSize: 13 }}>{greeting()},</Text>
          <Text style={{ color: C.text, fontSize: 22, fontWeight: '800' }} numberOfLines={1}>
            {p.name || 'Held'} {shopItem(g.inventory.equipped.badge)?.id !== 'badge_none' ? shopItem(g.inventory.equipped.badge)?.preview : ''}
          </Text>
        </View>
        <Pressable onPress={() => router.push('/shop')} style={{ backgroundColor: C.card, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: C.amber + '55' }}>
          <Text style={{ color: C.amber, fontWeight: '800' }}>◉ {fmt(g.coins)}</Text>
        </Pressable>
      </Row>

      <GlowCard>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.sub, fontWeight: '800', letterSpacing: 3, fontSize: 12 }}>LEVEL</Text>
            <Text style={{ color: C.text, fontSize: 56, fontWeight: '900', lineHeight: 60 }}>{lvl.level}</Text>
          </View>
          <View style={{ alignItems: 'center', borderWidth: 1.5, borderColor: rank.color, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: rank.color + '18' }}>
            <Text style={{ color: rank.color, fontWeight: '900', fontSize: 26 }}>{rank.id}</Text>
            <Text style={{ color: rank.color, fontSize: 10, fontWeight: '800', letterSpacing: 2 }}>RANG</Text>
          </View>
        </Row>
        <ProgressBar value={lvl.progress} height={12} style={{ marginTop: 12 }} />
        <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
          <Text style={{ color: C.text, fontWeight: '700' }}>{fmt(lvl.xpInLevel)} / {fmt(lvl.xpNeeded)} XP</Text>
          <Text style={{ color: C.dim, fontSize: 12 }}>{nr ? `Rang ${nr.id} ab Level ${nr.minLevel}` : 'Höchster Rang'}</Text>
        </Row>
        <Text style={{ color: C.dim, fontSize: 12, marginTop: 4 }}>Gesamt: {fmt(g.totalXp)} XP</Text>
      </GlowCard>

      <Card>
        <Row gap={16}>
          <Ring value={prog.ratio} size={96} stroke={10}>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '900' }}>{Math.round(prog.ratio * 100)}%</Text>
            <Text style={{ color: C.dim, fontSize: 10 }}>HEUTE</Text>
          </Ring>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={{ color: C.sub, fontSize: 12 }}>{formatDay(today)}</Text>
            <Row style={{ justifyContent: 'space-between' }}><Text style={{ color: C.sub }}>Erledigt</Text><Text style={{ color: C.green, fontWeight: '800' }}>{prog.done}</Text></Row>
            <Row style={{ justifyContent: 'space-between' }}><Text style={{ color: C.sub }}>Verbleibend</Text><Text style={{ color: C.text, fontWeight: '800' }}>{prog.total - prog.done}</Text></Row>
            <Row style={{ justifyContent: 'space-between' }}><Text style={{ color: C.sub }}>Serie 🔥</Text><Text style={{ color: C.orange, fontWeight: '800' }}>{streaks.quests.current} Tage</Text></Row>
          </View>
        </Row>
        <Text style={{ color: C.dim, fontSize: 11, marginTop: 10 }}>
          {g.activeDays.includes(today) ? '✓ Aktiver Tag erreicht' : `Aktiver Tag ab ${Math.round(g.settings.activeDayThreshold * 100)} % erledigter Tagesquests`}
        </Text>
      </Card>

      {T.h2('Gesundheit & Fitness', <Pressable onPress={() => router.push('/health')}><Text style={{ color: C.cyan, fontWeight: '700' }}>Details</Text></Pressable>)}
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {[
            { l: 'Wasser', v: h.waterMl / p.waterGoalMl, t: `${fmt(h.waterMl / 1000, 1)}L`, c: C.cyan, c2: C.blue },
            { l: 'Schritte', v: h.steps / p.stepGoal, t: h.steps >= 1000 ? `${fmt(h.steps / 1000, 1)}k` : fmt(h.steps), c: C.green, c2: C.cyan },
            { l: 'Schlaf', v: h.sleepHours / p.sleepGoal, t: `${fmt(h.sleepHours, 1)}h`, c: C.violet, c2: C.blue },
            { l: 'Protein', v: n.protein / p.proteinGoal, t: `${Math.round(n.protein)}g`, c: C.amber, c2: C.red },
          ].map((x) => (
            <View key={x.l} style={{ alignItems: 'center' }}>
              <Ring value={x.v} size={66} stroke={7} color={x.c} color2={x.c2}><Text style={{ color: C.text, fontWeight: '800', fontSize: 13 }}>{x.t}</Text></Ring>
              <Text style={{ color: C.sub, fontSize: 11, marginTop: 6 }}>{x.l}</Text>
            </View>
          ))}
        </View>
        <Row style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Text style={{ color: C.sub, fontSize: 13 }}>{fmt(n.kcal)} / {fmt(p.kcalGoal)} kcal · {trainedToday ? '🏋️ Training erledigt' : 'Noch kein Training'}</Text>
          <Pressable onPress={() => run((s) => updateHealth(s, today, { waterMl: healthOf(s, today).waterMl + 250 }))} style={{ backgroundColor: C.cyan + '22', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
            <Text style={{ color: C.cyan, fontWeight: '800' }}>+250 ml</Text>
          </Pressable>
        </Row>
      </Card>

      {T.h2(`Tägliche Quests · ${prog.done}/${prog.total}`, <Pressable onPress={() => router.push('/quests')}><Text style={{ color: C.cyan, fontWeight: '700' }}>Alle</Text></Pressable>)}
      {daily.length ? [...daily].sort((a, b) => Number(!!a.auto) - Number(!!b.auto)).map((q) => <QuestCard key={q.id} quest={q} compact onEdit={() => router.push({ pathname: '/quest-edit', params: { id: q.id } })} />) : <Empty text="Keine aktiven Tagesquests – aktiviere welche im Quest-Tab." />}

      {other.length ? T.h2('Woche & Monat') : null}
      {other.map((q) => <QuestCard key={q.id} quest={q} compact />)}
      <Text style={{ color: C.dim, fontSize: 11, textAlign: 'center', marginTop: 8 }}>Tippen = erledigen · ⚙︎ = wird automatisch aus deinen Daten erkannt · Lang drücken = bearbeiten</Text>
    </Screen>
  );
}
