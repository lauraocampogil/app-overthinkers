import { Platform } from 'react-native';

import { comeBackText, notificationText, SLOTS, trialEndsText, worriesText, type NoteCtx } from '../data/manifest';
import type { Worry } from '../lib/ritual';
import type { Reminders } from '../store/okio';
import { addDays, daysBetween, parse, todayIso } from './dates';

/* eslint-disable @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any */
let N: any = null;
if (Platform.OS !== 'web') {
  try {
    N = require('expo-notifications');
    N.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
    });
  } catch {
    N = null;
  }
}

/** Local notifications only: no server, no push entitlement, works with a free Apple ID. */
export async function askPermission(): Promise<boolean> {
  if (!N) return false;
  const cur = await N.getPermissionsAsync();
  if (cur.granted) return true;
  const res = await N.requestPermissionsAsync();
  return !!res.granted;
}

/** Whether this phone lets Okio send reminders (null on web or without the module). */
export async function notificationsAllowed(): Promise<boolean | null> {
  if (!N) return null;
  return !!(await N.getPermissionsAsync()).granted;
}

/** How many days ahead to schedule. iOS keeps at most 64 pending; 3 a day × 14 days stays under it. */
const DAYS_AHEAD = 14;

/**
 * Plans the next two weeks of reminders (a different line each day, with your mantra, goal or move), and
 * one gentle "come back" note two days after the last day you showed up. Called whenever the app opens.
 */
export async function scheduleReminders(ctx: Omit<NoteCtx, 'day'>, reminders: Reminders, lastActive: string | null, dayIndex: number, trialEnd: string | null = null, worries: Worry[] = []) {
  if (!N) return;
  await N.cancelAllScheduledNotificationsAsync();
  const perm = await N.getPermissionsAsync();
  if (!perm.granted) return;
  const now = new Date();
  const today = todayIso();
  for (let d = 0; d < DAYS_AHEAD; d++) {
    const day = addDays(today, d);
    for (const slot of SLOTS) {
      const r = reminders[slot];
      if (!r.on) continue;
      const [h, m] = r.time.split(':').map(Number);
      const at = parse(day);
      at.setHours(h, m, 0, 0);
      if (at <= now) continue;
      // On the evening a kept worry is due, the one reminder becomes "did they happen?" (still one a day).
      const due = slot === 'evening' ? worries.filter((w) => !w.outcome && w.askOn === day).length : 0;
      await N.scheduleNotificationAsync({
        content: { title: 'Okio', body: due ? worriesText(due) : notificationText(slot, { ...ctx, day: dayIndex + d }), data: { slot } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  }
  // The reminder the paywall promised: the day before the free trial ends.
  if (trialEnd) {
    const at = parse(addDays(trialEnd, -1));
    at.setHours(18, 0, 0, 0);
    if (at > now) {
      await N.scheduleNotificationAsync({
        content: { title: 'Okio', body: trialEndsText(), data: { slot: 'morning' } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  }
  if (lastActive && daysBetween(lastActive, today) < 2) {
    const at = parse(addDays(lastActive, 2));
    const [h, m] = reminders.evening.time.split(':').map(Number);
    at.setHours(h || 19, m || 0, 0, 0);
    if (at > now) {
      await N.scheduleNotificationAsync({
        content: { title: 'Okio', body: comeBackText({ ...ctx, day: dayIndex }), data: { slot: 'morning' } },
        trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  }
}

/** Opens the right ritual when a notification is tapped. */
export function onNotificationTap(cb: (slot: string) => void): () => void {
  if (!N) return () => {};
  const sub = N.addNotificationResponseReceivedListener((r: any) => cb(r?.notification?.request?.content?.data?.slot ?? 'morning'));
  return () => sub.remove();
}
