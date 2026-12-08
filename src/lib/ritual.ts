import { CYCLE_DAYS, repsFor, type MethodId, type Slot } from '../data/manifest';

import { addDays, daysBetween } from './dates';

/** One day in the journal. */
export type Entry = {
  /** Manifest: one goal written as if it already happened (or affirmation reps). */
  morning?: { goalId?: string; text?: string; reps?: string[]; at?: string };
  /** One move toward a goal. */
  midday?: { goalId?: string; action?: string; done?: boolean; reps?: string[]; at?: string };
  /** Close the day: good things, one sign you got closer (proof), mood. */
  evening?: { gratitude?: string[]; sign?: string; note?: string; mood?: number; reps?: string[]; at?: string };
  /** Guided journal pages (morning and/or evening, as the user chose). */
  journal?: { morning?: JournalPage; evening?: JournalPage };
  /** Empty your head: each thought you wrote, sorted into act / let go / want. */
  unload?: { thoughts: Thought[]; at?: string };
  done?: boolean;
};

export type JournalPage = { mood?: number; answers: { q: string; a: string }[]; at?: string };
export type JournalWhen = 'morning' | 'evening';

const pageDone = (p?: JournalPage) => !!p && (p.answers.some((x) => filled(x.a)) || !!p.mood);
/** A journal page counts once you answered one prompt (or just checked in your mood). */
export const journalDone = (e: Entry, when?: JournalWhen) => (when ? pageDone(e.journal?.[when]) : pageDone(e.journal?.morning) || pageDone(e.journal?.evening));

/** Journal progress: pages, words, days in a row with a page, and moods of the last days. */
export function journalStats(entries: Record<string, Entry>, today: string) {
  const days = Object.keys(entries).filter((d) => journalDone(entries[d])).sort();
  const words = days.reduce((n, d) => n + (['morning', 'evening'] as JournalWhen[]).reduce((m, w) => m + (entries[d].journal?.[w]?.answers ?? []).reduce((k, x) => k + (x.a.trim() ? x.a.trim().split(/\s+/).length : 0), 0), 0), 0);
  const pages = days.reduce((n, d) => n + (pageDone(entries[d].journal?.morning) ? 1 : 0) + (pageDone(entries[d].journal?.evening) ? 1 : 0), 0);
  let d = journalDone(entries[today] ?? {}) ? today : addDays(today, -1);
  let run = 0;
  while (entries[d] && journalDone(entries[d])) {
    run++;
    d = addDays(d, -1);
  }
  return { days, pages, words, run };
}

export type ThoughtKind = 'act' | 'let' | 'want';
export type Thought = { text: string; kind?: ThoughtKind };

/** Emptying your head counts for the day once every thought has a place. */
export const unloadDone = (e: Entry) => {
  const t = e.unload?.thoughts ?? [];
  return t.length > 0 && t.every((x) => !!x.kind);
};

/** Worries Okio has eaten, all time (what makes Okio grow). */
export const eaten = (entries: Record<string, Entry>) =>
  Object.values(entries).reduce((n, e) => n + (e.unload?.thoughts ?? []).filter((x) => x.kind === 'let').length, 0);

/** Okio grows a level for every few worries it eats; each level takes a little more. */
export function okioLevel(worries: number) {
  let level = 1;
  let need = 3;
  let left = worries;
  while (left >= need) {
    left -= need;
    level += 1;
    need += 2;
  }
  return { level, into: left, need };
}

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
  // One good thing or one sign you got closer is enough: gratitude loses its effect when it becomes a chore.
  return ((ev.gratitude ?? []).some(filled) || filled(ev.sign)) && repsDone(ev.reps, need);
}

/** One ritual is enough for the day to count (retention over intensity). All three give a sparkle. */
export const dayDone = (e: Entry, method: MethodId) => unloadDone(e) || journalDone(e) || slotDone(e, 'morning', method) || slotDone(e, 'midday', method) || slotDone(e, 'evening', method);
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

/** Days you did something for this goal (manifested it or made a move): feedback that it is moving. */
export const daysOnGoal = (entries: Record<string, Entry>, goalId: string) =>
  Object.values(entries).filter((e) => e.morning?.goalId === goalId || (e.midday?.goalId === goalId && e.midday?.done)).length;

/** Signs you got closer, newest first (the proof log). */
export const signs = (entries: Record<string, Entry>) =>
  Object.entries(entries)
    .filter(([, e]) => filled(e.evening?.sign))
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([date, e]) => ({ date, text: e.evening!.sign!.trim() }));

/** Which part of the day is now, from the clock. */
export function slotNow(now = new Date()): Slot {
  const h = now.getHours();
  return h < 12 ? 'morning' : h < 18 ? 'midday' : 'evening';
}
