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

  // Re-plan the next two weeks of reminders each time the app opens or goals, mantra or times change.
  const name = useOkio((s) => s.futureName);
  const mantra = useOkio((s) => s.mantra);
  const goals = useOkio((s) => s.goals);
  const trialEnd = useOkio((s) => s.trialEnd);
  const reminders = useOkio((s) => s.reminders);
  const onboarded = useOkio((s) => s.onboarded);
  const cycleStart = useOkio((s) => s.cycleStart);
  const lastActive = useOkio((s) => Object.keys(s.entries).filter((d) => s.entries[d].done).sort().pop() ?? null);
  useEffect(() => {
    if (onboarded) void scheduleReminders({ name, mantra, goals }, reminders, lastActive, cycleDay(cycleStart, todayIso()), trialEnd).catch(() => {});
  }, [onboarded, name, mantra, goals, reminders, lastActive, cycleStart, trialEnd]);
  // A reminder opens the journal page when that's what you set for this time of day, else the ritual.
  useEffect(() => onNotificationTap((slot) => {
    const jt = useOkio.getState().journalTime;
    const page = slot === 'morning' && jt !== 'evening' ? 'morning' : slot === 'evening' && jt !== 'morning' ? 'evening' : null;
    if (page) router.push({ pathname: '/page/[when]', params: { when: page } });
    else router.push({ pathname: '/ritual/[slot]', params: { slot } });
  }), []);

  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <OkioSnapshot />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="ritual/[slot]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="unload" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="page/[when]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="note" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="entry/[date]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="goal/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="goal/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="celebrate" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="paywall" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
