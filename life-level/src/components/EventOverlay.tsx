import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { rankForLevel } from '@/core/leveling';
import { useGame } from '@/store/useGame';
import { C, glow } from '@/theme';

/** Zeigt Level-Ups als Vollbild-Animation und alle anderen Events als Toasts. */
export function EventOverlay() {
  const event = useGame((st) => st.events[0]);
  const shift = useGame((st) => st.shiftEvent);
  const animStyle = useGame((st) => st.game.inventory.equipped.animation);
  const a = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!event) return;
    a.setValue(0); spin.setValue(0);
    Animated.timing(a, { toValue: 1, duration: event.type === 'levelUp' ? 700 : 260, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
    Animated.loop(Animated.timing(spin, { toValue: 1, duration: animStyle === 'anim_storm' ? 1500 : 4000, easing: Easing.linear, useNativeDriver: true })).start();
    if (event.type !== 'levelUp') {
      const t = setTimeout(() => Animated.timing(a, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => shift()), event.type === 'achievement' ? 2600 : 1500);
      return () => clearTimeout(t);
    }
  }, [event, a, spin, shift, animStyle]);

  if (!event) return null;

  if (event.type === 'levelUp') {
    const rank = rankForLevel(event.level);
    const colors: [string, string] = animStyle === 'anim_nova' ? [C.amber, C.red] : animStyle === 'anim_storm' ? [C.cyan, C.blue] : [C.blue, C.violet];
    return (
      <Modal transparent visible animationType="fade" onRequestClose={shift}>
        <Pressable style={st.back} onPress={shift}>
          <Animated.View style={{ opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }], alignItems: 'center' }}>
            <View style={{ width: 190, height: 190, alignItems: 'center', justifyContent: 'center' }}>
              <Animated.View style={[st.halo, StyleSheet.absoluteFill, { borderColor: colors[0], transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }, glow(colors[0], 40)]} />
              <LinearGradient colors={[colors[0] + '55', colors[1] + '22']} style={st.haloInner}>
                <Text style={st.lvlLabel}>LEVEL</Text>
                <Text style={st.lvl}>{event.level}</Text>
              </LinearGradient>
            </View>
            <Text style={st.title}>LEVEL UP!</Text>
            {event.rankChanged ? <Text style={[st.rank, { color: rank.color }]}>NEUER RANG: {rank.id}-RANG</Text> : <Text style={[st.rank, { color: rank.color }]}>{rank.id}-RANG</Text>}
            <Text style={st.reward}>Belohnung: +{event.reward} Coins ◉</Text>
            <Text style={st.hint}>Tippen zum Fortfahren</Text>
          </Animated.View>
        </Pressable>
      </Modal>
    );
  }

  const content =
    event.type === 'achievement' ? { icon: event.icon, title: `Erfolg: ${event.title}`, sub: `+${event.xp} XP · +${event.coins} Coins`, color: C.amber }
    : event.type === 'quest' ? { icon: '⚡', title: event.title, sub: `+${event.xp} XP${event.coins ? ` · +${event.coins} Coins` : ''}`, color: C.cyan }
    : event.type === 'streak' ? { icon: '🔥', title: event.label, sub: `+${event.xp} XP · +${event.coins} Coins`, color: C.orange }
    : { icon: 'ℹ︎', title: event.message, sub: '', color: C.violet };

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[st.toast, { borderColor: content.color + '88', opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] }, glow(content.color, 14)]}>
        <Pressable onPress={shift} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ fontSize: 24, marginRight: 12 }}>{content.icon}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontWeight: '800' }} numberOfLines={2}>{content.title}</Text>
            {content.sub ? <Text style={{ color: content.color, fontWeight: '700', marginTop: 2 }}>{content.sub}</Text> : null}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  back: { flex: 1, backgroundColor: '#03040AEE', alignItems: 'center', justifyContent: 'center' },
  halo: { width: 190, height: 190, borderRadius: 95, borderWidth: 3, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  haloInner: { width: 160, height: 160, borderRadius: 80, alignItems: 'center', justifyContent: 'center' },
  lvlLabel: { color: C.sub, fontWeight: '800', letterSpacing: 4 },
  lvl: { color: '#fff', fontSize: 64, fontWeight: '900' },
  title: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: 2, marginTop: 28 },
  rank: { fontSize: 16, fontWeight: '800', letterSpacing: 2, marginTop: 8 },
  reward: { color: C.amber, fontWeight: '700', marginTop: 14 },
  hint: { color: C.dim, marginTop: 30 },
  toast: { position: 'absolute', top: 60, left: 16, right: 16, backgroundColor: '#11141EF2', borderRadius: 18, borderWidth: 1, padding: 14 },
});
