import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold, useFonts } from '@expo-google-fonts/geist';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OkioSnapshot } from '@/components/OkioSnapshot';
import { todayIso } from '@/lib/dates';
import { onNotificationTap, scheduleReminders } from '@/lib/notifications';
import { cycleDay } from '@/lib/ritual';
import { useWidgetSync } from '@/lib/widget';
import { useOkio } from '@/store/okio';
import { colors } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  useWidgetSync();

  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  // Re-plan the next two weeks of notes from her each time the app opens or her settings change.
  const ego = useOkio((s) => s.ego);
  const reminders = useOkio((s) => s.reminders);
  const onboarded = useOkio((s) => s.onboarded);
  const cycleStart = useOkio((s) => s.cycleStart);
  const lastActive = useOkio((s) => Object.keys(s.entries).filter((d) => s.entries[d].done).sort().pop() ?? null);
  useEffect(() => {
    if (onboarded) void scheduleReminders(ego, reminders, lastActive, cycleDay(cycleStart, todayIso())).catch(() => {});
  }, [onboarded, ego, reminders, lastActive, cycleStart]);
  useEffect(() => onNotificationTap((slot) => router.push({ pathname: '/ritual/[slot]', params: { slot } })), []);

  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <OkioSnapshot />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="ritual/[slot]" options={{ presentation: 'formSheet', sheetGrabberVisible: true, sheetAllowedDetents: [0.94], animation: 'slide_from_bottom' }} />
        <Stack.Screen name="note" options={{ presentation: 'formSheet', sheetGrabberVisible: true, sheetAllowedDetents: [0.7], animation: 'slide_from_bottom' }} />
        <Stack.Screen name="entry/[date]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="celebrate" options={{ presentation: 'formSheet', sheetGrabberVisible: true, sheetAllowedDetents: [0.8], animation: 'slide_from_bottom' }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
