import type { MascotMood } from '@/components/Mascot';
import { useOkio } from '@/store/okio';

import { CYCLE_DAYS } from '../data/manifest';
import { todayIso } from './dates';
import { lockedInCycle, okioLevel, worryStats } from './ritual';

/**
 * How Okio grows (Finch-style, never sad): a bit more colour for every day you write a page in the
 * current cycle, fully coloured on day 30. Its level goes up with every page day and every worry you
 * check. Skip a day and it simply waits.
 */
export function mascotState(locked: number, todayDone: boolean, cyclesDone: number, achieved = 0) {
  const earned = Math.min(1, locked / CYCLE_DAYS);
  return {
    earned,
    color: todayDone ? Math.max(earned, 0.15) : earned * 0.7,
    bond: Math.min(1, (cyclesDone * 2 + achieved * 2 + (todayDone ? 1 : 0)) / 6),
    mood: (todayDone ? 'happy' : 'calm') as MascotMood,
  };
}

export function useMascot() {
  const s = useOkio();
  const today = s.entries[todayIso()] ?? {};
  const locked = lockedInCycle(s.entries, s.cycleStart);
  const days = Object.values(s.entries).filter((e) => e.done).length;
  const points = days + worryStats(s.worries).checked;
  return {
    seed: s.seed || 'okio',
    locked,
    days,
    ...okioLevel(points),
    ...mascotState(locked, !!today.done, s.cyclesDone, s.goals.filter((g) => g.achievedAt).length),
  };
}
