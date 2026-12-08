import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { CYCLE_DAYS, type AreaId, type Goal, type MethodId, type Slot } from '../data/manifest';
import { addDays, daysBetween, todayIso } from '../lib/dates';
import type { Lang } from '../i18n';
import { dayDone, type Entry, type Worry, type WorryOutcome } from '../lib/ritual';

export type Plan = 'free' | 'monthly' | 'yearly' | 'founder';
export const isPro = (p: Plan) => p !== 'free';

export type Reminders = Record<Slot, { on: boolean; time: string }>;

type State = {
  onboarded: boolean;
  /** Chosen language; null follows the phone. */
  lang: Lang | null;
  /** Nature sound and room sounds. */
  sound: boolean;
  /** Okio reads its lines out loud. */
  voice: boolean;
  /** Worries Okio keeps (postponed), and whether they happened when Okio asked later. */
  worries: Worry[];
  /** Things you said you want while emptying your head: one tap turns them into goals. */
  wishes: { id: string; text: string; on: string }[];
  name: string;
  /** Under 18: safer wording, no AI on the journal. */
  minor: boolean;
  avatar: string | null;
  /** Seeds the mascot: same seed, same Okio. */
  seed: string;
  plan: Plan;
  /** What you call your future self ("Future Laura"). */
  futureName: string;
  /** Short line shown on Today and in notifications. */
  mantra: string;
  /** Bold affirmations ("I am…") instead of believable ones ("I'm becoming…"). */
  bold: boolean;
  goals: Goal[];
  method: MethodId;
  /** When the guided journal happens: morning, evening or both. */
  journalTime: 'morning' | 'evening' | 'both';
  reminders: Reminders;
  cycleStart: string;
  cyclesDone: number;
  entries: Record<string, Entry>;
  /** Contextual paywall already shown after the 3-day streak. */
  paywallSeen: boolean;
  /** Last day of the free trial, so the promised reminder goes out the day before. */
  trialEnd: string | null;
  /** Day the morning note was last opened (it opens at the morning time; a new one comes each day). */
  noteSeen: string | null;
  lastLocked: string | null;
};

export type NewGoal = { area: AreaId; text: string; why?: string; affirmations: string[]; step?: string };

type Actions = {
  finishOnboarding: (p: { name: string; minor: boolean; futureName: string; mantra: string; bold: boolean; goal: NewGoal; reminders: Reminders }) => void;
  /** Update today's entry; returns true when this change made the day count. */
  write: (patch: (e: Entry) => Entry) => boolean;
  addGoal: (g: NewGoal) => string;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  removeGoal: (id: string) => void;
  setMantra: (m: string) => void;
  setBold: (b: boolean) => void;
  setFutureName: (n: string) => void;
  setMethod: (m: MethodId) => void;
  setJournalTime: (t: 'morning' | 'evening' | 'both') => void;
  setLang: (l: Lang | null) => void;
  setSound: (on: boolean) => void;
  setVoice: (on: boolean) => void;
  keepWorries: (texts: string[]) => void;
  addWishes: (texts: string[]) => void;
  removeWish: (id: string) => void;
  answerWorry: (id: string, outcome: WorryOutcome) => void;
  setReminders: (r: Reminders) => void;
  setAvatar: (uri: string | null) => void;
  setName: (n: string) => void;
  setPlan: (p: Plan, trialDays?: number) => void;
  markPaywallSeen: () => void;
  seeNote: () => void;
  reset: () => void;
};

export const DEFAULT_REMINDERS: Reminders = {
  morning: { on: true, time: '08:30' },
  midday: { on: false, time: '13:00' },
  evening: { on: false, time: '21:30' },
};

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const makeGoal = (g: NewGoal): Goal => ({ id: newId(), createdAt: todayIso(), ...g, affirmations: g.affirmations.filter((a) => a.trim()) });

const initial: State = {
  onboarded: false,
  lang: null,
  sound: true,
  voice: true,
  worries: [],
  wishes: [],
  name: '',
  minor: false,
  avatar: null,
  seed: '',
  plan: 'free',
  futureName: '',
  mantra: '',
  bold: false,
  goals: [],
  method: 'scripting',
  journalTime: 'evening',
  reminders: DEFAULT_REMINDERS,
  cycleStart: todayIso(),
  cyclesDone: 0,
  entries: {},
  paywallSeen: false,
  trialEnd: null,
  noteSeen: null,
  lastLocked: null,
};

export const useOkio = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      finishOnboarding: ({ goal, ...p }) => set({ onboarded: true, ...p, goals: [makeGoal(goal)], cycleStart: todayIso() }),
      write: (patch) => {
        const s = get();
        const t = todayIso();
        const prev = s.entries[t] ?? {};
        const next = patch(prev);
        const done = dayDone(next);
        const locked = done && !prev.done;
        let cycleStart = s.cycleStart;
        let cyclesDone = s.cyclesDone;
        // A finished cycle starts a new one; Okio keeps a sparkle per cycle.
        if (daysBetween(s.cycleStart, t) >= CYCLE_DAYS) {
          cycleStart = t;
          cyclesDone += 1;
        }
        set({ entries: { ...s.entries, [t]: { ...next, done } }, lastLocked: locked ? t : s.lastLocked, cycleStart, cyclesDone });
        return locked;
      },
      addGoal: (g) => {
        const goal = makeGoal(g);
        set((s) => ({ goals: [...s.goals, goal] }));
        return goal.id;
      },
      updateGoal: (id, patch) => set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),
      removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
      setMantra: (mantra) => set({ mantra }),
      setBold: (bold) => set({ bold }),
      setFutureName: (futureName) => set({ futureName }),
      setMethod: (method) => set({ method }),
      setJournalTime: (journalTime) => set({ journalTime }),
      setLang: (lang) => set({ lang }),
      setSound: (sound) => set({ sound }),
      setVoice: (voice) => set({ voice }),
      // Okio asks again in 3 days: long enough for most worries to resolve (LaFreniere & Newman's worry outcome journal).
      keepWorries: (texts) => set((s) => ({ worries: [...s.worries, ...texts.map((text) => ({ id: newId(), text, keptOn: todayIso(), askOn: addDays(todayIso(), 3) }))] })),
      addWishes: (texts) => set((s) => ({ wishes: [...s.wishes, ...texts.map((text) => ({ id: newId(), text, on: todayIso() }))] })),
      removeWish: (id) => set((s) => ({ wishes: s.wishes.filter((w) => w.id !== id) })),
      answerWorry: (id, outcome) => set((s) => ({ worries: s.worries.map((w) => (w.id === id ? { ...w, outcome, answeredOn: todayIso() } : w)) })),
      setReminders: (reminders) => set({ reminders }),
      setAvatar: (avatar) => set({ avatar }),
      setName: (name) => set({ name }),
      setPlan: (plan, trialDays) => set({ plan, trialEnd: trialDays ? addDays(todayIso(), trialDays) : null }),
      markPaywallSeen: () => set({ paywallSeen: true }),
      seeNote: () => set({ noteSeen: todayIso() }),
      reset: () => set({ ...initial, lang: get().lang, seed: get().seed, cycleStart: todayIso() }),
    }),
    {
      name: 'okio-journal',
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      // v1 had an "alter ego" (name, traits, vision): keep the name and turn the vision into a first goal.
      migrate: (old, version) => {
        const s = (old ?? {}) as Record<string, unknown> & { ego?: { name?: string; vision?: string }; method?: string };
        if (version < 2) {
          const vision = s.ego?.vision?.trim();
          const goals: Goal[] = vision ? [{ id: newId(), area: 'selflove', text: vision, affirmations: ["I'm becoming someone who shows up for themselves."], createdAt: todayIso() }] : [];
          const method = s.method === 'gratitude' ? 'scripting' : s.method;
          const { ego, vision: _v, ...rest } = s as Record<string, unknown> & { ego?: { name?: string }; vision?: unknown };
          return { ...rest, method, futureName: ego?.name ?? '', mantra: '', bold: false, goals } as unknown as State & Actions;
        }
        return s as unknown as State & Actions;
      },
      onRehydrateStorage: () => (st) => {
        if (st && !st.seed) useOkio.setState({ seed: `okio-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` });
      },
    },
  ),
);

/** Yesterday, for "come back" logic. */
export const yesterday = () => addDays(todayIso(), -1);
