import { useArc } from '@/store/arc';

import { isComplete, missedDay, todayIso } from './arc-logic';
import { RANKS, rankFor } from './progression';
import type { MascotMood } from '@/components/Mascot';

/** Days locked in before Okio shows all its colours: three weeks, the time a habit needs to stick. */
export const FULL_COLOUR_DAYS = 21;

/** Pure: how much colour and sparkle Okio shows, and its mood, for a given state. */
export function mascotState(lockedDays: number, todayDone: boolean, atRisk: boolean) {
  const rank = rankFor(lockedDays);
  return {
    color: Math.min(1, lockedDays / FULL_COLOUR_DAYS),
    bond: Math.min(1, (rank.index + rank.progress) / (RANKS.length - 1)),
    mood: (todayDone ? 'happy' : atRisk ? 'tired' : 'calm') as MascotMood,
  };
}

/** Okio for the current person: seed from the store, colour from locked days, mood from today. */
export function useMascot() {
  const s = useArc();
  const t = todayIso();
  const locked = Object.values(s.days).filter((d) => d.done).length;
  const today = s.days[t];
  const done = !!today && isComplete(today);
  const late = new Date().getHours() >= 20;
  const missed = s.active ? !!missedDay(s.days, s.active.start, t, s.handled) : false;
  return { seed: s.seed || 'okio', ...mascotState(locked, done, !done && (late || missed)) };
}
