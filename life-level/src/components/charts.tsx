import React, { useState } from 'react';
import { Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { C, fmt } from '@/theme';

function useWidth(initial = 300) {
  const [w, setW] = useState(initial);
  return { w, onLayout: (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width) };
}

export function BarChart({ data, height = 140, color = C.blue, color2 = C.violet, goal, unit = '' }: { data: { label: string; value: number }[]; height?: number; color?: string; color2?: string; goal?: number; unit?: string }) {
  const { w, onLayout } = useWidth();
  const max = Math.max(1, goal ?? 0, ...data.map((d) => d.value));
  const top = 16, bottom = 18, ch = height - top - bottom;
  const bw = w / Math.max(1, data.length);
  const hasData = data.some((d) => d.value > 0);
  return (
    <View onLayout={onLayout}>
      <Svg width={w} height={height}>
        <Defs><LinearGradient id="bar" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color2} /><Stop offset="1" stopColor={color} /></LinearGradient></Defs>
        {goal ? <Line x1={0} x2={w} y1={top + ch - (goal / max) * ch} y2={top + ch - (goal / max) * ch} stroke={C.cyan} strokeDasharray="4 4" strokeOpacity={0.6} /> : null}
        {data.map((d, i) => {
          const h = (d.value / max) * ch;
          return (
            <React.Fragment key={i}>
              <Rect x={i * bw + bw * 0.18} y={top + ch - Math.max(h, d.value > 0 ? 2 : 0)} width={bw * 0.64} height={Math.max(h, d.value > 0 ? 2 : 0)} rx={Math.min(5, bw * 0.3)} fill="url(#bar)" />
              {d.label ? <SvgText x={i * bw + bw / 2} y={height - 4} fill={C.dim} fontSize={10} textAnchor="middle">{d.label}</SvgText> : null}
            </React.Fragment>
          );
        })}
        <SvgText x={2} y={11} fill={C.dim} fontSize={10}>{`max ${fmt(Math.max(...data.map((d) => d.value)), 1)}${unit}`}</SvgText>
      </Svg>
      {!hasData ? <Text style={{ position: 'absolute', top: height / 2 - 10, width: '100%', textAlign: 'center', color: C.dim }}>Noch keine Daten in diesem Zeitraum</Text> : null}
    </View>
  );
}

export function LineChart({ data, height = 150, color = C.cyan, unit = '' }: { data: { label: string; value: number }[]; height?: number; color?: string; unit?: string }) {
  const { w, onLayout } = useWidth();
  if (data.length === 0) return <Text style={{ color: C.dim, textAlign: 'center', paddingVertical: 30 }}>Noch keine Daten</Text>;
  const vals = data.map((d) => d.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (max - min < 1) { min -= 1; max += 1; }
  const top = 14, bottom = 20, left = 34, ch = height - top - bottom, cw = w - left - 8;
  const x = (i: number) => left + (data.length === 1 ? cw / 2 : (i / (data.length - 1)) * cw);
  const y = (v: number) => top + ch - ((v - min) / (max - min)) * ch;
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.value)}`).join(' ');
  const area = `${path} L${x(data.length - 1)},${top + ch} L${x(0)},${top + ch} Z`;
  const step = Math.ceil(data.length / 5);
  return (
    <View onLayout={onLayout}>
      <Svg width={w} height={height}>
        <Defs><LinearGradient id="area" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity={0.35} /><Stop offset="1" stopColor={color} stopOpacity={0} /></LinearGradient></Defs>
        {[min, (min + max) / 2, max].map((v, i) => (
          <React.Fragment key={i}>
            <Line x1={left} x2={w} y1={y(v)} y2={y(v)} stroke={C.border} strokeWidth={1} />
            <SvgText x={left - 4} y={y(v) + 3} fill={C.dim} fontSize={10} textAnchor="end">{fmt(v, v < 10 ? 1 : 0)}</SvgText>
          </React.Fragment>
        ))}
        <Path d={area} fill="url(#area)" />
        <Path d={path} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
        {data.map((d, i) => <Circle key={i} cx={x(i)} cy={y(d.value)} r={3} fill={C.bg} stroke={color} strokeWidth={2} />)}
        {data.map((d, i) => (i % step === 0 || i === data.length - 1 ? <SvgText key={`l${i}`} x={x(i)} y={height - 4} fill={C.dim} fontSize={10} textAnchor="middle">{d.label}</SvgText> : null))}
      </Svg>
      {unit ? <Text style={{ color: C.dim, fontSize: 10, position: 'absolute', right: 8, top: 0 }}>{unit}</Text> : null}
    </View>
  );
}

/** Kalender-Heatmap eines Monats. */
export function MonthCalendar({ year, month, marked, color = C.blue }: { year: number; month: number; marked: Record<string, number>; color?: string }) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = new Date();
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => <Text key={d} style={{ flex: 1, textAlign: 'center', color: C.dim, fontSize: 11, marginBottom: 6 }}>{d}</Text>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((d, i) => {
          const key = d ? `${year}-${pad(month + 1)}-${pad(d)}` : '';
          const n = d ? marked[key] ?? 0 : 0;
          const isToday = d && today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}>
              {d ? (
                <View style={{ flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: n ? color + (n > 1 ? 'DD' : '88') : '#151926', borderWidth: isToday ? 1.5 : 0, borderColor: C.cyan }}>
                  <Text style={{ color: n ? '#fff' : C.dim, fontSize: 12, fontWeight: n ? '800' : '500' }}>{d}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}
