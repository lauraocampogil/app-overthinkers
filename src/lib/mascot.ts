import { useArc } from '@/store/arc';
import type { MascotMood } from '@/components/Mascot';
import { arcById } from '@/data/arcs';

import { daysBetween, isComplete, missedDay, todayIso } from './arc-logic';

/**
 * How Okio works (Finch's "care for it" + a challenge you finish):
 *  - Every arc, Okio starts grey and lights up a bit more with every day you lock in. It is fully lit on the
 *    last day of THAT arc, whatever its length: day 7 of a detox, day 30 of Monk Mode, day 75 of 75 Hard.
 *  - Every day it waits for you: dimmer until today is locked in, then it lights up (happy, one more sparkle).
 *  - Miss a day and it gets tired. In a strict arc (75 Hard) you restart at day 1, and so does its colour.
 *  - Finish an arc and Okio keeps a sparkle for good: veterans' Okios glow, new ones don't.
 */
export type MascotInput = {
  /** Days locked in during the current arc. */
  arcLocked: number;
  /** Length of the current arc (0 when there is none). */
  arcDays: number;
  todayDone: boolean;
  atRisk: boolean;
  /** Arcs finished, ever. */
  arcsFinished: number;
};

/** Before today is locked in, Okio shows this share of the colour it has earned. */
export const WAITING_DIM = 0.7;
/** The first locked day already gives a visible glimmer, even in a 75-day arc. */
export const FIRST_GLIMMER = 0.12;
/** Sparkles: 2 per finished arc, +1 while today is locked in (out of 6). */
const SPARKLES = 6;

export function mascotState({ arcLocked, arcDays, todayDone, atRisk, arcsFinished }: MascotInput) {
  const earned = arcDays ? Math.min(1, arcLocked / arcDays) : arcsFinished ? 1 : 0;
  const color = todayDone ? Math.max(earned, FIRST_GLIMMER) : earned * WAITING_DIM;
  const bond = Math.min(1, (arcsFinished * 2 + (todayDone ? 1 : 0)) / SPARKLES);
  const mood: MascotMood = todayDone ? 'happy' : atRisk ? 'tired' : 'calm';
  return { color, bond, mood, earned };
}

/** Okio for the current person. */
export function useMascot() {
  const s = useArc();
  const t = todayIso();
  const arc = s.active ? arcById(s.active.arcId) : undefined;
  const start = s.active?.start;
  const arcLocked = start ? Object.entries(s.days).filter(([d, l]) => l.done && daysBetween(start, d) >= 0).length : 0;
  const today = s.days[t];
  const done = !!today && isComplete(today);
  const late = new Date().getHours() >= 20;
  const missed = s.active ? !!missedDay(s.days, s.active.start, t, s.handled) : false;
  return {
    seed: s.seed || 'okio',
    arcDays: arc?.days ?? 0,
    arcLocked,
    ...mascotState({ arcLocked, arcDays: arc?.days ?? 0, todayDone: done, atRisk: !done && (late || missed), arcsFinished: s.history.length }),
  };
}
