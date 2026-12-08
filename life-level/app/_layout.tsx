import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EventOverlay } from '@/components/EventOverlay';
import { useGame } from '@/store/useGame';
import { C } from '@/theme';

export default function RootLayout() {
  const hydrated = useGame((s) => s.hydrated);
  const onboarded = useGame((s) => s.game.onboarded);
  const segments = useSegments();

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.blue} /></View>;
  }
  const inOnboarding = segments[0] === 'onboarding';
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!onboarded && !inOnboarding ? <Redirect href="/onboarding" /> : null}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="workout" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="quest-edit" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
      <EventOverlay />
    </SafeAreaProvider>
  );
}
