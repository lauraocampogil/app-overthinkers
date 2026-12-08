import type { Verify } from '@/data/arcs';

import type { DayHealth } from './health';

/**
 * What a check returned. 'preview' means no verification server is set up yet (development and the web
 * preview): it counts so the app can be tried, and the screen says it wasn't really checked.
 */
export type Verdict = 'ok' | 'rejected' | 'pending' | 'preview';
export type Shot = { uri: string; at: string; verdict: Verdict; reason?: string; hash?: string };

/** Everything logged for one rule on one day. */
export type RuleLog = {
  photos?: Shot[];
  /** Reading: what the person says the pages were about. */
  summary?: string;
  /** Reading: Okio's verdict on photo + summary together. */
  verdict?: Verdict;
  reason?: string;
  /** Focus timer: seconds done today. */
  timerSec?: number;
  /** Water logged in Okio when Health isn't available. */
  waterMl?: number;
  /** Workouts the person says were outdoors (Health doesn't always know). */
  outdoor?: Record<string, true>;
  /** Honour rules: when it was confirmed. */
  confirmedAt?: string;
};

export const passed = (v?: Verdict) => v === 'ok' || v === 'preview';
const hhmm = (s: string) => s.slice(0, 5);

/** Words in a summary (letters only). */
export const words = (s = '') => (s.trim().match(/[\p{L}\p{N}']+/gu) ?? []).length;
/** Minimum summary length for N pages: about four words a page, never under 30. */
export const minWords = (pages: number) => Math.max(30, pages * 4);

export type Measure = { done: boolean; progress: number; label: string };

/** Pure: is the rule met, how far along it is, and a short label for the row. */
export function measure(v: Verify, log: RuleLog = {}, health: DayHealth | null = null): Measure {
  switch (v.kind) {
    case 'steps': {
      const n = health?.steps ?? 0;
      return { done: n >= v.target, progress: Math.min(1, n / v.target), label: `${n.toLocaleString('en-US')} / ${v.target.toLocaleString('en-US')} steps` };
    }
    case 'workout': {
      const need = v.count ?? 1;
      const long = (health?.workouts ?? []).filter((w) => w.minutes >= v.minutes);
      const outdoor = long.some((w) => w.outdoor === true || log.outdoor?.[w.id]);
      const done = long.length >= need && (!v.outdoor || outdoor);
      const label = v.outdoor && long.length >= need && !outdoor ? 'Mark one as outdoors' : `${Math.min(long.length, need)} / ${need} × ${v.minutes} min`;
      return { done, progress: Math.min(1, long.length / need) * (v.outdoor && !outdoor ? 0.9 : 1), label };
    }
    case 'water': {
      const ml = Math.max(health?.waterMl ?? 0, log.waterMl ?? 0);
      return { done: ml >= v.ml, progress: Math.min(1, ml / v.ml), label: `${(ml / 1000).toFixed(1)} / ${(v.ml / 1000).toFixed(1)} L` };
    }
    case 'read': {
      const has = !!log.photos?.length;
      const enough = words(log.summary) >= minWords(v.pages);
      const done = has && enough && passed(log.verdict);
      const label = log.verdict === 'rejected' ? 'Not accepted, try again' : log.verdict === 'pending' ? 'Okio is checking…' : done ? 'Checked by Okio' : has ? 'Summary next' : 'Not started yet';
      return { done, progress: (Number(has) + Number(enough) + Number(done)) / 3, label };
    }
    case 'meal': {
      const shots = log.photos ?? [];
      const ok = shots.filter((s) => passed(s.verdict)).length;
      const bad = shots.some((s) => s.verdict === 'rejected');
      return { done: ok >= v.meals && !bad, progress: Math.min(1, ok / v.meals), label: bad ? 'A meal broke the diet' : `${ok} / ${v.meals} meals checked` };
    }
    case 'timer': {
      const sec = log.timerSec ?? 0;
      const goal = v.minutes * 60;
      return { done: sec >= goal, progress: Math.min(1, sec / goal), label: `${Math.floor(sec / 60)} / ${v.minutes} min` };
    }
    case 'wake': {
      const shot = log.photos?.find((s) => hhmm(s.at) <= v.by && s.verdict !== 'rejected');
      const late = !shot && !!log.photos?.length;
      return { done: !!shot, progress: shot ? 1 : 0, label: shot ? `Up at ${hhmm(shot.at)}` : late ? `Too late (after ${v.by})` : `Photo before ${v.by}` };
    }
    case 'photo': {
      const ok = !!log.photos?.some((s) => s.verdict !== 'rejected');
      return { done: ok, progress: Number(ok), label: ok ? 'Photo in' : `Take a photo` };
    }
    case 'honour':
      return { done: !!log.confirmedAt, progress: Number(!!log.confirmedAt), label: log.confirmedAt ? `Confirmed ${log.confirmedAt}` : 'Your word, your squad sees it' };
  }
}

/** Missions are plain sentences: pick how to measure them from the words. */
export function missionVerify(text: string): Verify {
  const steps = text.match(/([\d,.]+)\s*steps/i);
  if (steps) return { kind: 'steps', target: Number(steps[1].replace(/[,.]/g, '')) };
  const walk = text.match(/walk\s+(\d+)\s*min/i);
  if (walk) return { kind: 'workout', minutes: Number(walk[1]), outdoor: true };
  const mins = text.match(/(\d+)\s*min/i);
  if (mins) return { kind: 'timer', minutes: Number(mins[1]), label: 'Mission' };
  if (/clean|cook|write|letter|plan/i.test(text)) return { kind: 'photo', label: 'proof of the mission' };
  return { kind: 'honour' };
}
