import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/theme';

const icon = (name: keyof typeof Ionicons.glyphMap) => ({ color, focused }: { color: import('react-native').ColorValue; focused: boolean }) => (
  <Ionicons name={(focused ? name : `${name}-outline`) as keyof typeof Ionicons.glyphMap} size={24} color={String(color)} />
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.cyan,
        tabBarInactiveTintColor: C.dim,
        tabBarStyle: { backgroundColor: '#0A0C12F5', borderTopColor: C.border, height: 86, paddingTop: 8 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'HOME', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="fitness" options={{ title: 'FITNESS', tabBarIcon: icon('barbell') }} />
      <Tabs.Screen name="health" options={{ title: 'HEALTH', tabBarIcon: icon('heart') }} />
      <Tabs.Screen name="quests" options={{ title: 'QUESTS', tabBarIcon: icon('flash') }} />
      <Tabs.Screen name="profile" options={{ title: 'PROFILE', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
