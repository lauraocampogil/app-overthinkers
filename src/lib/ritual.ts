import { CYCLE_DAYS } from '../data/manifest';

import { addDays, daysBetween } from './dates';

export type JournalWhen = 'morning' | 'evening';
export type ThoughtKind = 'act' | 'let' | 'want';
export type Thought = { text: string; kind?: ThoughtKind };

/**
 * One page of the journal. Morning: feeling, what's spinning (sorted), today's one step.
 * Evening: feeling, worry check, what's left for tomorrow, one good thing.
 */
export type Page = {
  feeling?: string;
  thoughts?: Thought[];
  /** The one thing you'll do, and when (a concrete "when" makes it far more likely to happen). */
  step?: { text: string; when?: string; done?: boolean };
  /** Evening: everything left for tomorrow, specific, so the head can rest. */
  tomorrow?: string;
  good?: string;
  /** Morning: your goal pictured as already done, in one sentence (it becomes a star). */
  manifest?: { goalId?: string; text: string };
  at?: string;
};

/** One day. `journal` is the current model; the rest is kept so older days still show. */
export type Entry = {
  journal?: { morning?: Page; evening?: Page };
  morning?: { goalId?: string; text?: string; reps?: string[]; at?: string };
  midday?: { goalId?: string; action?: string; done?: boolean; reps?: string[]; at?: string };
  evening?: { gratitude?: string[]; sign?: string; note?: string; mood?: number; reps?: string[]; at?: string };
  done?: boolean;
};

export type WorryOutcome = 'no' | 'yes' | 'better';
export type Worry = { id: string; text: string; keptOn: string; askOn: string; outcome?: WorryOutcome; answeredOn?: string };

const filled = (s?: string) => !!s && s.trim().length > 0;

/** A page counts once you named a feeling or wrote anything. */
export const pageDone = (p?: Page) => !!p && (!!p.feeling || !!p.thoughts?.length || filled(p.tomorrow) || filled(p.good) || filled(p.step?.text) || filled(p.manifest?.text));
export const journalDone = (e: Entry, when?: JournalWhen) => (when ? pageDone(e.journal?.[when]) : pageDone(e.journal?.morning) || pageDone(e.journal?.evening));

/** One page is enough for the day to count. Older rituals still count for old days. */
export const dayDone = (e: Entry) => journalDone(e) || filled(e.morning?.text) || !!e.midday?.done || filled(e.evening?.sign) || (e.evening?.gratitude ?? []).some(filled);

/** Today's step, if you set one this morning. */
export const todayStep = (e: Entry) => e.journal?.morning?.step;

/** Worries due for "did it happen?" today. */
export const dueWorries = (worries: Worry[], today: string) => worries.filter((w) => !w.outcome && daysBetween(w.askOn, today) >= 0);

/** The proof that worry lies: of the worries you checked, how many didn't happen. */
export function worryStats(worries: Worry[]) {
  const checked = worries.filter((w) => w.outcome);
  const didnt = checked.filter((w) => w.outcome === 'no' || w.outcome === 'better').length;
  return { kept: worries.length, checked: checked.length, didnt, waiting: worries.length - checked.length };
}

/** Journal progress: days with a page, pages, words, days in a row. */
export function journalStats(entries: Record<string, Entry>, today: string) {
  const days = Object.keys(entries).filter((d) => journalDone(entries[d])).sort();
  const words = (p?: Page) =>
    [p?.tomorrow, p?.good, p?.step?.text, ...(p?.thoughts ?? []).map((x) => x.text)].reduce((n, s) => n + (s?.trim() ? s.trim().split(/\s+/).length : 0), 0);
  const pages = days.reduce((n, d) => n + (pageDone(entries[d].journal?.morning) ? 1 : 0) + (pageDone(entries[d].journal?.evening) ? 1 : 0), 0);
  const total = days.reduce((n, d) => n + words(entries[d].journal?.morning) + words(entries[d].journal?.evening), 0);
  let d = journalDone(entries[today] ?? {}) ? today : addDays(today, -1);
  let run = 0;
  while (entries[d] && journalDone(entries[d])) {
    run++;
    d = addDays(d, -1);
  }
  return { days, pages, words: total, run };
}

/** Consecutive days that counted, ending today (or yesterday if today is still open). */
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

/** Days that counted inside the current cycle. */
export const lockedInCycle = (entries: Record<string, Entry>, start: string) =>
  Object.entries(entries).filter(([d, e]) => e.done && daysBetween(start, d) >= 0 && daysBetween(start, d) < CYCLE_DAYS).length;

/** Okio grows a level for every few worries you checked; each level takes a little more. */
export function okioLevel(points: number) {
  let level = 1;
  let need = 3;
  let left = points;
  while (left >= need) {
    left -= need;
    level += 1;
    need += 2;
  }
  return { level, into: left, need };
}

/** Morning until 15:00, evening after: which page fits the clock. */
export const pageForNow = (hour: number): JournalWhen => (hour < 15 ? 'morning' : 'evening');

/** Stars in Okio's sky: one per good thing and one per goal pictured as done. Per goal when given. */
export function starCount(entries: Record<string, Entry>, goalId?: string) {
  let n = 0;
  for (const e of Object.values(entries)) {
    for (const p of [e.journal?.morning, e.journal?.evening]) {
      if (!p) continue;
      if (p.manifest?.text && (!goalId || p.manifest.goalId === goalId)) n++;
      if (!goalId && p.good?.trim()) n++;
    }
    if (goalId && e.morning?.goalId === goalId && e.morning.text) n++;
  }
  return n;
}
