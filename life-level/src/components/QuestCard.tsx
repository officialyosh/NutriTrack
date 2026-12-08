import React, { useRef, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { DIFFICULTY, INTERVAL_LABEL } from '@/core/defaults';
import { autoProgress, completeQuest, isCompleted, undoQuest } from '@/core/engine';
import { dayKey } from '@/core/dates';
import type { Quest } from '@/core/types';
import { run, useGame } from '@/store/useGame';
import { C, fmt } from '@/theme';
import { ProgressBar } from './ui';

export function QuestCard({ quest, onEdit, compact }: { quest: Quest; onEdit?: () => void; compact?: boolean }) {
  const today = dayKey();
  const g = useGame((st) => st.game);
  const done = isCompleted(g, quest, today);
  const cat = g.categories.find((c) => c.id === quest.categoryId);
  const progress = autoProgress(g, quest, today);
  const busy = useRef(false); // UI-Sperre zusätzlich zur Engine-Prüfung gegen Doppel-Taps
  const scale = useRef(new Animated.Value(1)).current;
  const burst = useRef(new Animated.Value(0)).current;
  const [confirmUndo, setConfirmUndo] = useState(false);
  const color = cat?.color ?? C.blue;

  const onPress = () => {
    if (quest.auto || busy.current) return;
    if (done) {
      if (!confirmUndo) { setConfirmUndo(true); setTimeout(() => setConfirmUndo(false), 2500); return; }
      busy.current = true;
      run((s) => undoQuest(s, quest.id));
      setConfirmUndo(false);
      setTimeout(() => (busy.current = false), 300);
      return;
    }
    busy.current = true;
    run((s) => completeQuest(s, quest.id));
    burst.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.04, duration: 120, useNativeDriver: true }),
        Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]),
      Animated.timing(burst, { toValue: 1, duration: 900, useNativeDriver: true }),
    ]).start(() => (busy.current = false));
  };

  return (
    <Animated.View style={{ transform: [{ scale }], marginBottom: 10 }}>
      <Pressable onPress={onPress} onLongPress={onEdit} delayLongPress={350}
        style={{ backgroundColor: done ? color + '14' : C.card, borderRadius: 18, borderWidth: 1, borderColor: done ? color + '66' : C.border, padding: compact ? 12 : 14, flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 30, height: 30, borderRadius: 10, borderWidth: 2, borderColor: done ? color : C.border, backgroundColor: done ? color : 'transparent', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
          {done ? <Text style={{ color: '#05060A', fontWeight: '900' }}>✓</Text> : quest.auto ? <Text style={{ color: C.dim, fontSize: 12 }}>⚙︎</Text> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: done ? C.sub : C.text, fontWeight: '700', fontSize: 15, textDecorationLine: done ? 'line-through' : 'none' }} numberOfLines={1}>{quest.title}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 3, alignItems: 'center', flexWrap: 'wrap' }}>
            <Text style={{ color, fontSize: 11, fontWeight: '700' }}>{cat?.name ?? '—'}</Text>
            <Text style={{ color: DIFFICULTY[quest.difficulty].color, fontSize: 11, fontWeight: '600' }}>{DIFFICULTY[quest.difficulty].label}</Text>
            {!compact ? <Text style={{ color: C.dim, fontSize: 11 }}>{INTERVAL_LABEL[quest.interval]}</Text> : null}
            {quest.auto ? <Text style={{ color: C.dim, fontSize: 11 }}>automatisch</Text> : null}
            {confirmUndo ? <Text style={{ color: C.amber, fontSize: 11, fontWeight: '700' }}>Nochmal tippen = rückgängig</Text> : null}
          </View>
          {progress && !done ? (
            <View style={{ marginTop: 8 }}>
              <ProgressBar value={progress[0] / progress[1]} height={5} color={color} color2={C.cyan} />
              <Text style={{ color: C.dim, fontSize: 11, marginTop: 3 }}>
                {quest.auto?.type === 'calories' ? `${progress[2]} · Ziel ±10 %` : `${fmt(progress[0], 1)} / ${fmt(progress[1])} ${progress[2]}`}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
          <Text style={{ color: C.cyan, fontWeight: '800' }}>+{quest.xp} XP</Text>
          {quest.coins ? <Text style={{ color: C.amber, fontSize: 12, fontWeight: '700' }}>+{quest.coins} ◉</Text> : null}
        </View>
        <Animated.Text pointerEvents="none" style={{ position: 'absolute', right: 18, top: 4, color: C.cyan, fontWeight: '900', fontSize: 16,
          opacity: burst.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] }),
          transform: [{ translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }}>+{quest.xp} XP</Animated.Text>
      </Pressable>
    </Animated.View>
  );
}
