import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { CYCLE_DAYS, type AlterEgo, type MethodId, type Slot } from '../data/manifest';
import { addDays, daysBetween, todayIso } from '../lib/dates';
import { dayDone, type Entry } from '../lib/ritual';

export type Plan = 'free' | 'monthly' | 'yearly' | 'founder';
export const isPro = (p: Plan) => p !== 'free';

export type VisionItem = { id: string; uri?: string; text?: string };
export type Reminders = Record<Slot, { on: boolean; time: string }>;

type State = {
  onboarded: boolean;
  name: string;
  /** Under 18: safer wording, no AI on the journal. */
  minor: boolean;
  avatar: string | null;
  /** Seeds the mascot: same seed, same Okio. */
  seed: string;
  plan: Plan;
  ego: AlterEgo;
  method: MethodId;
  reminders: Reminders;
  cycleStart: string;
  cyclesDone: number;
  entries: Record<string, Entry>;
  vision: VisionItem[];
  /** The paywall was shown once (after the first evening ritual). */
  paywallSeen: boolean;
  /** Last day that locked in (for the celebration). */
  lastLocked: string | null;
};

type Actions = {
  finishOnboarding: (p: { name: string; minor: boolean; ego: AlterEgo; method: MethodId; reminders: Reminders }) => void;
  /** Update today's entry; returns true when this change made the day count. */
  write: (patch: (e: Entry) => Entry) => boolean;
  setEgo: (ego: AlterEgo) => void;
  setMethod: (m: MethodId) => void;
  setReminders: (r: Reminders) => void;
  setAvatar: (uri: string | null) => void;
  setName: (n: string) => void;
  setPlan: (p: Plan) => void;
  addVision: (v: Omit<VisionItem, 'id'>) => void;
  removeVision: (id: string) => void;
  markPaywallSeen: () => void;
  reset: () => void;
};

export const DEFAULT_REMINDERS: Reminders = {
  morning: { on: true, time: '08:30' },
  midday: { on: false, time: '13:00' },
  evening: { on: false, time: '21:30' },
};

const initial: State = {
  onboarded: false,
  name: '',
  minor: false,
  avatar: null,
  seed: '',
  plan: 'free',
  ego: { name: '', traits: [], areas: [], vision: '' },
  method: 'scripting',
  reminders: DEFAULT_REMINDERS,
  cycleStart: todayIso(),
  cyclesDone: 0,
  entries: {},
  vision: [],
  paywallSeen: false,
  lastLocked: null,
};

export const useOkio = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      finishOnboarding: ({ name, minor, ego, method, reminders }) =>
        set({ onboarded: true, name, minor, ego, method, reminders, cycleStart: todayIso() }),
      write: (patch) => {
        const s = get();
        const t = todayIso();
        const prev = s.entries[t] ?? {};
        const next = patch(prev);
        const done = dayDone(next, s.method);
        const locked = done && !prev.done;
        let cycleStart = s.cycleStart;
        let cyclesDone = s.cyclesDone;
        // A finished cycle starts a new one the next day; Okio keeps a sparkle per cycle.
        if (daysBetween(s.cycleStart, t) >= CYCLE_DAYS) {
          cycleStart = t;
          cyclesDone += 1;
        }
        set({ entries: { ...s.entries, [t]: { ...next, done } }, lastLocked: locked ? t : s.lastLocked, cycleStart, cyclesDone });
        return locked;
      },
      setEgo: (ego) => set({ ego }),
      setMethod: (method) => set({ method }),
      setReminders: (reminders) => set({ reminders }),
      setAvatar: (avatar) => set({ avatar }),
      setName: (name) => set({ name }),
      setPlan: (plan) => set({ plan }),
      addVision: (v) => set((s) => ({ vision: [{ id: `${Date.now()}`, ...v }, ...s.vision] })),
      removeVision: (id) => set((s) => ({ vision: s.vision.filter((x) => x.id !== id) })),
      markPaywallSeen: () => set({ paywallSeen: true }),
      reset: () => set({ ...initial, seed: get().seed, cycleStart: todayIso() }),
    }),
    {
      name: 'okio-journal',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      onRehydrateStorage: () => (st) => {
        if (st && !st.seed) useOkio.setState({ seed: `okio-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` });
      },
    },
  ),
);

/** Yesterday, for "come back" logic. */
export const yesterday = () => addDays(todayIso(), -1);
