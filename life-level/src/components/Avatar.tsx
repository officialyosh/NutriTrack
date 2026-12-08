import React from 'react';
import { Text, View } from 'react-native';
import { shopItem } from '@/core/shop';
import { useG } from '@/store/useGame';
import { C, glow } from '@/theme';

export function Avatar({ size = 56 }: { size?: number }) {
  const eq = useG((g) => g.inventory.equipped);
  const frame = shopItem(eq.frame);
  const avatar = shopItem(eq.avatar);
  const color = frame?.color ?? C.border;
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, borderWidth: 2.5, borderColor: color, alignItems: 'center', justifyContent: 'center', backgroundColor: C.cardHi }, eq.frame !== 'frame_basic' ? glow(color, 12) : null]}>
      <Text style={{ fontSize: size * 0.5 }}>{avatar?.preview ?? '🧑'}</Text>
    </View>
  );
}
