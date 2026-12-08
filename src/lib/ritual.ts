import { CYCLE_DAYS, repsFor, type MethodId, type Slot } from '../data/manifest';

import { addDays, daysBetween } from './dates';

/** One day in the journal. */
export type Entry = {
  morning?: { text?: string; reps?: string[]; at?: string };
  midday?: { action?: string; done?: boolean; reps?: string[]; at?: string };
  evening?: { gratitude?: string[]; sign?: string; note?: string; mood?: number; reps?: string[]; at?: string };
  done?: boolean;
};

const filled = (s?: string) => !!s && s.trim().length > 0;
const repsDone = (reps: string[] | undefined, need: number) => need === 0 || (reps ?? []).filter(filled).length >= need;

/** Pure: is this part of the day done, for this method? */
export function slotDone(e: Entry, slot: Slot, method: MethodId): boolean {
  const need = repsFor(method, slot);
  if (slot === 'morning') {
    const m = e.morning ?? {};
    return need ? repsDone(m.reps, need) : filled(m.text) && (m.text ?? '').trim().split(/\s+/).length >= 8;
  }
  if (slot === 'midday') return !!e.midday?.done && repsDone(e.midday?.reps, need);
  const ev = e.evening ?? {};
  return (ev.gratitude ?? []).filter(filled).length >= 3 && repsDone(ev.reps, need);
}

/** One ritual is enough for the day to count (retention over intensity). All three give a sparkle. */
export const dayDone = (e: Entry, method: MethodId) => slotDone(e, 'morning', method) || slotDone(e, 'midday', method) || slotDone(e, 'evening', method);
export const fullDay = (e: Entry, method: MethodId) => slotDone(e, 'morning', method) && slotDone(e, 'midday', method) && slotDone(e, 'evening', method);
export const slotsLeft = (e: Entry, method: MethodId) => (['morning', 'midday', 'evening'] as Slot[]).filter((s) => !slotDone(e, s, method)).length;

/** Consecutive locked days ending today (or yesterday if today is still open). */
export function streak(entries: Record<string, Entry>, today: string) {
  let d = entries[today]?.done ? today : addDays(today, -1);
  let n = 0;
  while (entries[d]?.done) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Day of the current cycle (1-based). */
export const cycleDay = (start: string, today: string) => Math.min(CYCLE_DAYS, daysBetween(start, today) + 1);

/** Locked days inside the current cycle. */
export const lockedInCycle = (entries: Record<string, Entry>, start: string) =>
  Object.entries(entries).filter(([d, e]) => e.done && daysBetween(start, d) >= 0 && daysBetween(start, d) < CYCLE_DAYS).length;

/** Which part of the day is now, from the clock. */
export function slotNow(now = new Date()): Slot {
  const h = now.getHours();
  return h < 12 ? 'morning' : h < 18 ? 'midday' : 'evening';
}
