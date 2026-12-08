import React, { useEffect, useRef } from 'react';
import {
  Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Stop } from 'react-native-svg';
import { C, R, glow } from '@/theme';

export function Screen({ children, title, subtitle, right, scroll = true }: { children: React.ReactNode; title?: string; subtitle?: string; right?: React.ReactNode; scroll?: boolean }) {
  const header = title ? (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        {subtitle ? <Text style={s.kicker}>{subtitle}</Text> : null}
        <Text style={s.h1}>{title}</Text>
      </View>
      {right}
    </View>
  ) : null;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={['#121433', '#07080C', '#07080C']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {scroll ? (
            <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {header}
              {children}
            </ScrollView>
          ) : (
            <View style={[s.scroll, { flex: 1 }]}>{header}{children}</View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

export function Card({ children, style, onPress, accent }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accent?: string }) {
  const body = (
    <View style={[s.card, accent ? { borderColor: accent + '55' } : null, style]}>{children}</View>
  );
  return onPress ? <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}>{body}</Pressable> : body;
}

export function GlowCard({ children, style, colors = [C.blue, C.violet] }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; colors?: [string, string] }) {
  return (
    <LinearGradient colors={[colors[0] + 'AA', colors[1] + '55', '#00000000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: R.xl, padding: 1, marginBottom: 14 }, glow(colors[0], 24)]}>
      <View style={[{ backgroundColor: '#0D0F18', borderRadius: R.xl - 1, padding: 18 }, style]}>{children}</View>
    </LinearGradient>
  );
}

export const T = {
  h2: (t: string, right?: React.ReactNode) => (
    <View style={s.h2row}><Text style={s.h2}>{t}</Text>{right}</View>
  ),
};

export function Label({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.label, style]}>{children}</Text>;
}
export function Body({ children, style, numberOfLines }: { children: React.ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return <Text numberOfLines={numberOfLines} style={[s.body, style]}>{children}</Text>;
}

export function ProgressBar({ value, color = C.blue, color2 = C.violet, height = 8, style }: { value: number; color?: string; color2?: string; height?: number; style?: StyleProp<ViewStyle> }) {
  const v = Math.max(0, Math.min(1, isFinite(value) ? value : 0));
  const anim = useRef(new Animated.Value(v)).current;
  useEffect(() => { Animated.timing(anim, { toValue: v, duration: 600, useNativeDriver: false }).start(); }, [v, anim]);
  return (
    <View style={[{ height, borderRadius: height, backgroundColor: '#1E2330', overflow: 'hidden' }, style]}>
      <Animated.View style={{ height, width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }), borderRadius: height, overflow: 'hidden' }}>
        <LinearGradient colors={[color, color2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  );
}

export function Ring({ value, size = 84, stroke = 9, color = C.blue, color2 = C.cyan, children }: { value: number; size?: number; stroke?: number; color?: string; color2?: string; children?: React.ReactNode }) {
  const v = Math.max(0, Math.min(1, isFinite(value) ? value : 0));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const id = `g${color.slice(1)}${color2.slice(1)}`;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGrad id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={color} /><Stop offset="1" stopColor={color2} /></SvgGrad>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#1E2330" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={`url(#${id})`} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`} strokeDashoffset={circ * (1 - v)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', disabled, small, style, icon }: { title: string; onPress: () => void; variant?: 'primary' | 'ghost' | 'danger' | 'subtle'; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; icon?: string }) {
  const pad = small ? { paddingVertical: 8, paddingHorizontal: 12 } : { paddingVertical: 14, paddingHorizontal: 18 };
  const txt = <Text style={[s.btnTxt, small && { fontSize: 13 }, variant === 'danger' && { color: C.red }, variant === 'ghost' && { color: C.cyan }]}>{icon ? `${icon}  ` : ''}{title}</Text>;
  return (
    <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [{ opacity: disabled ? 0.4 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      {variant === 'primary' ? (
        <LinearGradient colors={[C.blue, C.violet]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.btn, pad, glow(C.blue, 10)]}>{txt}</LinearGradient>
      ) : (
        <View style={[s.btn, pad, { backgroundColor: variant === 'subtle' ? C.cardHi : 'transparent', borderWidth: 1, borderColor: variant === 'danger' ? C.red + '66' : C.border }]}>{txt}</View>
      )}
    </Pressable>
  );
}

export function Chip({ label, active, onPress, color = C.blue }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: color + '26', borderColor: color }]}>
      <Text style={[s.chipTxt, active && { color: C.text }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <View style={s.seg}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, value === o.value && s.segActive]}>
          <Text style={[s.segTxt, value === o.value && { color: C.text }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Field({ label, value, onChangeText, numeric, placeholder, multiline, suffix, style }: { label?: string; value: string; onChangeText: (t: string) => void; numeric?: boolean; placeholder?: string; multiline?: boolean; suffix?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      {label ? <Text style={s.fieldLabel}>{label}</Text> : null}
      <View style={s.inputWrap}>
        <TextInput
          value={value}
          onChangeText={(t) => onChangeText(numeric ? t.replace(',', '.').replace(/[^0-9.]/g, '') : t)}
          keyboardType={numeric ? 'decimal-pad' : 'default'}
          placeholder={placeholder}
          placeholderTextColor={C.dim}
          multiline={multiline}
          style={[s.input, multiline && { minHeight: 70, textAlignVertical: 'top' }]}
        />
        {suffix ? <Text style={{ color: C.sub, marginLeft: 6 }}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export function Stepper({ value, onChange, step = 1, min = 0, max = 100000, format = (v: number) => String(v) }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; format?: (v: number) => string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={() => onChange(Math.max(min, +(value - step).toFixed(2)))} style={s.stepBtn}><Text style={s.stepTxt}>−</Text></Pressable>
      <Text style={{ color: C.text, fontWeight: '700', minWidth: 56, textAlign: 'center' }}>{format(value)}</Text>
      <Pressable onPress={() => onChange(Math.min(max, +(value + step).toFixed(2)))} style={s.stepBtn}><Text style={s.stepTxt}>+</Text></Pressable>
    </View>
  );
}

export function Rating({ value, onChange, labels, color = C.violet }: { value: number; onChange: (v: number) => void; labels?: [string, string]; color?: string }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => onChange(n === value ? 0 : n)} style={[s.rate, n <= value && { backgroundColor: color + '33', borderColor: color }]}>
            <Text style={{ color: n <= value ? C.text : C.dim, fontWeight: '700' }}>{n}</Text>
          </Pressable>
        ))}
      </View>
      {labels ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}><Text style={s.tiny}>{labels[0]}</Text><Text style={s.tiny}>{labels[1]}</Text></View> : null}
    </View>
  );
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}><View style={{ flex: 1, backgroundColor: '#000000AA' }} /></Pressable>
        <View style={s.sheet}>
          <View style={s.grabber} />
          <View style={[s.h2row, { marginTop: 4 }]}>
            <Text style={[s.h2, { fontSize: 20 }]}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={12}><Text style={{ color: C.sub, fontSize: 22 }}>✕</Text></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 560 }} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Stat({ label, value, sub, color = C.text }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.tiny}>{label.toUpperCase()}</Text>
      <Text style={{ color, fontSize: 20, fontWeight: '800', marginTop: 2 }}>{value}</Text>
      {sub ? <Text style={s.tiny}>{sub}</Text> : null}
    </View>
  );
}

export const Row = ({ children, style, gap = 10 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
);

export const Empty = ({ text }: { text: string }) => <Text style={[s.body, { color: C.dim, textAlign: 'center', paddingVertical: 14 }]}>{text}</Text>;

export const s = StyleSheet.create({
  scroll: { padding: 18, paddingBottom: 120 },
  header: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 18, marginTop: 6 },
  kicker: { color: C.cyan, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginBottom: 4 },
  h1: { color: C.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  h2row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, marginTop: 8 },
  h2: { color: C.text, fontSize: 17, fontWeight: '800', letterSpacing: 0.3 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, borderWidth: 1, borderColor: C.border, marginBottom: 12 },
  label: { color: C.sub, fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  body: { color: C.sub, fontSize: 14, lineHeight: 20 },
  tiny: { color: C.dim, fontSize: 11, fontWeight: '600', letterSpacing: 0.6 },
  btn: { borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 15, letterSpacing: 0.3 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  chipTxt: { color: C.sub, fontSize: 13, fontWeight: '600' },
  seg: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 14, padding: 4, borderWidth: 1, borderColor: C.border, marginBottom: 14 },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segActive: { backgroundColor: C.cardHi, borderWidth: 1, borderColor: C.blue + '66' },
  segTxt: { color: C.sub, fontWeight: '700', fontSize: 12 },
  fieldLabel: { color: C.sub, fontSize: 12, fontWeight: '700', marginBottom: 6, letterSpacing: 0.5 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12 },
  input: { flex: 1, color: C.text, fontSize: 16, paddingVertical: 11 },
  stepBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.cardHi, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  stepTxt: { color: C.text, fontSize: 18, fontWeight: '700' },
  rate: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface },
  sheet: { backgroundColor: '#10131C', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 36, borderWidth: 1, borderColor: C.border },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.border, marginBottom: 10 },
});
