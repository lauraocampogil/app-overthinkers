import type { MascotMood } from '@/components/Mascot';
import { useOkio } from '@/store/okio';

import { CYCLE_DAYS } from '../data/manifest';
import { todayIso } from './dates';
import { eaten, fullDay, lockedInCycle, okioLevel } from './ritual';

/**
 * How Okio grows: grey on day 1 of a cycle, a bit more colour for every day you show up (one ritual is
 * enough), fully coloured on day 30. It never gets sad: skip a day and it simply waits, a little dimmer.
 * Finished cycles leave sparkles; a full day (all three rituals) adds one for today.
 */
export function mascotState(locked: number, todayDone: boolean, todayFull: boolean, cyclesDone: number, achieved = 0) {
  const earned = Math.min(1, locked / CYCLE_DAYS);
  return {
    earned,
    color: todayDone ? Math.max(earned, 0.12) : earned * 0.7,
    // Real progress shows: every achieved goal and finished cycle adds sparkle.
    bond: Math.min(1, (cyclesDone * 2 + achieved * 2 + (todayFull ? 1 : 0)) / 6),
    mood: (todayDone ? 'happy' : 'calm') as MascotMood,
  };
}

export function useMascot() {
  const s = useOkio();
  const today = s.entries[todayIso()] ?? {};
  const locked = lockedInCycle(s.entries, s.cycleStart);
  const worries = eaten(s.entries);
  return { seed: s.seed || 'okio', locked, worries, ...okioLevel(worries), ...mascotState(locked, !!today.done, fullDay(today, s.method), s.cyclesDone, s.goals.filter((g) => g.achievedAt).length) };
}

/**
 * Okio's point of view: the app fills with colour as you show up. Gradients start soft (but never
 * grey: the floor keeps Okio's tones visible) and reach full colour on the last day of the cycle.
 */
export const bloomFor = (earned: number) => 0.55 + 0.45 * Math.min(1, Math.max(0, earned));
export function useBloom() {
  const s = useOkio();
  return bloomFor(lockedInCycle(s.entries, s.cycleStart) / CYCLE_DAYS);
}
