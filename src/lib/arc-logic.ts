import { MISSIONS, type Arc } from '../data/arcs';
import type { RuleLog } from './measure';

/** Local dates as YYYY-MM-DD. Never toISOString (that is UTC). */
const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayIso = (now = new Date()) => iso(now);
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);

export type DayLog = {
  rules: boolean[];
  mission: boolean;
  /** Local file URI (or remote URL once uploaded) of today's proof photo. */
  proof: string | null;
  proofAt?: string;
  done: boolean;
  /** Covered by a streak freeze. */
  frozen?: boolean;
  /** What was measured for each rule ('r0', 'r1'… and 'm' for the mission). */
  log?: Record<string, RuleLog>;
};

export const emptyDay = (arc: Arc): DayLog => ({ rules: arc.rules.map(() => false), mission: false, proof: null, done: false });

/** A day counts when every rule, the mission and the proof are in. */
export const isComplete = (d: DayLog) => d.rules.every(Boolean) && d.mission && !!d.proof;

/** Steps still open today (each rule, the mission, the proof). */
export const stepsLeft = (d: DayLog) => d.rules.filter((x) => !x).length + (d.mission ? 0 : 1) + (d.proof ? 0 : 1);
export const progress = (d: DayLog) => {
  const total = d.rules.length + 2;
  return (total - stepsLeft(d)) / total;
};

/** Day number of the arc for a given date (1-based, capped at the arc length). */
export const dayNumber = (arc: Arc, start: string, day: string) => Math.min(arc.days, daysBetween(start, day) + 1);

/** Consecutive done days ending today (or yesterday if today is still open). */
export function streak(days: Record<string, DayLog>, start: string, today: string) {
  let d = days[today]?.done ? today : addDays(today, -1);
  let count = 0;
  while (days[d]?.done && daysBetween(start, d) >= 0) {
    count++;
    d = addDays(d, -1);
  }
  return count;
}

/** Yesterday, if it belonged to the arc and was not done (and the person has not dealt with it yet). */
export function missedDay(days: Record<string, DayLog>, start: string, today: string, handled: Record<string, true>) {
  const y = addDays(today, -1);
  if (daysBetween(start, y) < 0) return null;
  if (days[y]?.done || handled[y]) return null;
  return y;
}

/** Same arc + same day = same mission for everyone in the squad. */
export function missionFor(arc: Arc, n: number) {
  if (arc.missions?.length) return arc.missions[(n - 1) % arc.missions.length];
  return MISSIONS[(n * 7 + arc.days) % MISSIONS.length];
}

export const BADGES = ['Early bird', 'Iron will', 'Hydrated', 'Bookworm', 'No excuses', 'Squad carry', 'Cold mind'] as const;

export type Reward =
  | { kind: 'badge'; badge: string }
  | { kind: 'freeze' }
  | { kind: 'squad'; from: string }
  | { kind: 'progress'; percent: number; left: number };

/**
 * Variable reward after a day is locked in (the slot machine): what comes, and how big, is never certain.
 * `roll` is injectable so the odds can be tested.
 */
export function rollReward(opts: { owned: string[]; squadmate?: string; n: number; arcDays: number; roll?: number; pick?: number }): Reward {
  const roll = opts.roll ?? Math.random();
  const missing = BADGES.filter((b) => !opts.owned.includes(b));
  if (roll < 0.4 && missing.length) return { kind: 'badge', badge: missing[Math.floor((opts.pick ?? Math.random()) * missing.length)] };
  if (roll < 0.6) return { kind: 'freeze' };
  if (roll < 0.8 && opts.squadmate) return { kind: 'squad', from: opts.squadmate };
  return { kind: 'progress', percent: Math.round((opts.n / opts.arcDays) * 100), left: opts.arcDays - opts.n };
}
