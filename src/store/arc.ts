import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { arcById } from '../data/arcs';
import { addDays, dayNumber, emptyDay, isComplete, rollReward, todayIso, type DayLog, type Reward } from '../lib/arc-logic';
import type { DayHealth } from '../lib/health';
import { measure, missionVerify, type RuleLog } from '../lib/measure';
import { missionFor } from '../lib/arc-logic';
import { EMBERS, FREEZE_PRICE, THEMES, gemForDay } from '../lib/progression';

export type Mode = 'solo' | 'duo' | 'squad';
export type Member = { id: string; name: string; doneToday: boolean; streak: number };
export type Squad = { id: string | null; name: string; code: string; streak: number; members: Member[] };
export type Plan = 'free' | 'monthly' | 'yearly' | 'founder';
export type Active = { arcId: string; mode: Mode; start: string };
/** An arc that is running but not the one on Today (you can run two at once). */
export type Run = { active: Active; days: Record<string, DayLog>; handled: Record<string, true>; firstProofDay: string | null };
/** Free: one arc at a time. Pro: two. */
export const maxArcs = (p: Plan) => (p === 'free' ? 1 : 2);

type State = {
  onboarded: boolean;
  name: string;
  plan: Plan;
  active: Active | null;
  /** Other running arcs (switch with switchArc). */
  others: Run[];
  /** Profile photo (local URI). */
  avatar: string | null;
  /** The person connected Apple Health / Health Connect once. */
  healthLinked: boolean;
  /** Hashes of proof photos already used, so one photo can't prove two days. */
  proofHashes: string[];
  days: Record<string, DayLog>;
  /** Missed days the person has already answered (freeze, restart or keep going). */
  handled: Record<string, true>;
  firstProofDay: string | null;
  squad: Squad | null;
  badges: string[];
  freezes: number;
  history: { arcId: string; end: string }[];
  notif: { mission: boolean; squad: boolean; risk: boolean; morning: boolean };
  /** Reward of the last locked-in day, shown on the celebration screen. */
  lastReward: Reward | null;
  /** Gem unlocked by the last locked-in day, if it was a milestone. */
  lastGem: string | null;
  embers: number;
  gems: string[];
  themes: string[];
  theme: string;
  /** Side quests done, per day: [quest 1, quest 2]. */
  quests: Record<string, [boolean, boolean]>;
  /** Daily phone hours from onboarding (for the projection). */
  screenHours: number;
  /** Seeds the mascot: same seed, same Okio. Becomes the user id once accounts sync. */
  seed: string;
};

type Actions = {
  finishOnboarding: (name: string, arcId: string, mode: Mode) => void;
  startArc: (arcId: string, mode: Mode) => void;
  toggleRule: (i: number) => boolean;
  toggleMission: () => boolean;
  setProof: (uri: string) => boolean;
  useFreeze: () => void;
  restartArc: () => void;
  keepGoing: () => void;
  setPlan: (p: Plan) => void;
  setName: (n: string) => void;
  toggleNotif: (k: keyof State['notif']) => void;
  completeQuest: (i: 0 | 1) => void;
  buyTheme: (id: string) => boolean;
  selectTheme: (id: string) => void;
  buyFreeze: () => boolean;
  setScreenHours: (h: number) => void;
  /** Log something for a rule ('r0'… or 'm'), then re-measure the day. Returns true when the day locked in. */
  logRule: (key: string, patch: Partial<RuleLog> | ((prev: RuleLog) => RuleLog)) => boolean;
  /** New Health numbers came in: re-measure today. */
  syncHealth: (h: DayHealth) => boolean;
  /** Run another arc next to the current one (Pro). */
  addArc: (arcId: string, mode: Mode) => void;
  /** Show another running arc on Today. */
  switchArc: (arcId: string) => void;
  /** Stop an arc (the current one or another). */
  leaveArc: (arcId: string) => void;
  setAvatar: (uri: string | null) => void;
  setHealthLinked: (v: boolean) => void;
  rememberHash: (hash: string) => void;
  reset: () => void;
};

const newSquad = (name: string): Squad => ({
  id: null,
  name: `${name}'s squad`,
  code: `ARC-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
  streak: 0,
  members: [],
});

const initial: State = {
  onboarded: false,
  name: '',
  plan: 'free',
  active: null,
  others: [],
  avatar: null,
  healthLinked: false,
  proofHashes: [],
  days: {},
  handled: {},
  firstProofDay: null,
  squad: null,
  badges: [],
  freezes: 1,
  history: [],
  notif: { mission: true, squad: true, risk: true, morning: true },
  lastReward: null,
  lastGem: null,
  embers: 0,
  gems: [],
  themes: ['classic'],
  theme: 'classic',
  quests: {},
  screenHours: 5,
  seed: '',
};

export const isPro = (p: Plan) => p !== 'free';

/** Last Health numbers (not saved: they are read again from Health). */
let health: DayHealth | null = null;

/** Measure every rule and the mission from what was logged and from Health. */
function remeasure(arcId: string, start: string, day: DayLog): DayLog {
  const arc = arcById(arcId)!;
  const log = day.log ?? {};
  const n = dayNumber(arc, start, todayIso());
  return {
    ...day,
    rules: arc.rules.map((r, i) => measure(r.verify, log[`r${i}`], health).done),
    mission: measure(missionVerify(missionFor(arc, n)), log.m, health).done,
  };
}

export const useArc = create<State & Actions>()(
  persist(
    (set, get) => {
      /** Re-evaluates today; returns true when this change locked the day in. */
      const commit = (day: DayLog): boolean => {
        const s = get();
        if (!s.active) return false;
        const arc = arcById(s.active.arcId)!;
        const t = todayIso();
        const was = s.days[t]?.done ?? false;
        const next = { ...day, done: isComplete(day) };
        const locked = next.done && !was;
        const prev = s.days[t] ?? emptyDay(arc);
        const delta =
          (next.rules.filter(Boolean).length - prev.rules.filter(Boolean).length) * EMBERS.rule +
          (Number(next.mission) - Number(prev.mission)) * EMBERS.mission +
          (next.proof && !prev.proof ? EMBERS.proof : 0) +
          (locked ? EMBERS.lock : 0);
        let patch: Partial<State> = { days: { ...s.days, [t]: next }, embers: Math.max(0, s.embers + delta) };
        if (locked) {
          const n = dayNumber(arc, s.active.start, t);
          const reward = rollReward({ owned: s.badges, squadmate: s.squad?.members[0]?.name, n, arcDays: arc.days });
          const gem = gemForDay(n);
          const newGem = gem && !s.gems.includes(`${arc.id}:${gem.name}`) ? gem.name : null;
          patch = {
            ...patch,
            lastReward: reward,
            lastGem: newGem,
            gems: newGem ? [...s.gems, `${arc.id}:${newGem}`] : s.gems,
            badges: reward.kind === 'badge' ? [...s.badges, reward.badge] : s.badges,
            freezes: reward.kind === 'freeze' ? s.freezes + 1 : s.freezes,
            history: n >= arc.days ? [{ arcId: arc.id, end: t }, ...s.history] : s.history,
          };
        }
        set(patch);
        return locked;
      };
      const today = (): DayLog => {
        const s = get();
        const arc = arcById(s.active!.arcId)!;
        return s.days[todayIso()] ?? emptyDay(arc);
      };

      return {
        ...initial,
        finishOnboarding: (name, arcId, mode) => {
          set({ onboarded: true, name });
          get().startArc(arcId, mode);
        },
        startArc: (arcId, mode) => {
          const arc = arcById(arcId)!;
          const s = get();
          set({
            active: { arcId, mode, start: arc.startsOn ?? todayIso() },
            days: {},
            handled: {},
            firstProofDay: null,
            squad: mode === 'solo' ? s.squad : s.squad ?? newSquad(s.name || 'My'),
          });
        },
        /** Honour rules only: everything else is measured (see logRule). */
        toggleRule: (i) => {
          const now = new Date();
          const at = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          return get().logRule(`r${i}`, (p) => ({ ...p, confirmedAt: p.confirmedAt ? undefined : at }));
        },
        toggleMission: () => {
          const now = new Date();
          const at = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
          return get().logRule('m', (p) => ({ ...p, confirmedAt: p.confirmedAt ? undefined : at }));
        },
        setProof: (uri) => {
          if (!get().active) return false;
          const d = today();
          const now = new Date();
          if (!get().firstProofDay) set({ firstProofDay: todayIso() });
          return commit({ ...d, proof: uri, proofAt: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` });
        },
        useFreeze: () => {
          const s = get();
          if (!s.active || s.freezes < 1) return;
          const arc = arcById(s.active.arcId)!;
          const y = addDays(todayIso(), -1);
          set({
            freezes: s.freezes - 1,
            days: { ...s.days, [y]: { rules: arc.rules.map(() => true), mission: true, proof: null, done: true, frozen: true } },
          });
        },
        restartArc: () => {
          const s = get();
          if (!s.active) return;
          set({ active: { ...s.active, start: todayIso() }, days: {}, handled: {}, firstProofDay: null });
        },
        keepGoing: () => set((s) => ({ handled: { ...s.handled, [addDays(todayIso(), -1)]: true } })),
        setPlan: (plan) => set({ plan }),
        setName: (name) => set({ name }),
        toggleNotif: (k) => set((s) => ({ notif: { ...s.notif, [k]: !s.notif[k] } })),
        completeQuest: (i) => {
          const t = todayIso();
          const s = get();
          const q = s.quests[t] ?? [false, false];
          if (q[i]) return;
          const next: [boolean, boolean] = [q[0], q[1]];
          next[i] = true;
          set({ quests: { ...s.quests, [t]: next }, embers: s.embers + EMBERS.quest });
        },
        buyTheme: (id) => {
          const s = get();
          const th = THEMES.find((x) => x.id === id);
          if (!th || s.themes.includes(id) || s.embers < th.price) return false;
          set({ embers: s.embers - th.price, themes: [...s.themes, id], theme: id });
          return true;
        },
        selectTheme: (id) => {
          if (get().themes.includes(id)) set({ theme: id });
        },
        buyFreeze: () => {
          const s = get();
          if (s.embers < FREEZE_PRICE) return false;
          set({ embers: s.embers - FREEZE_PRICE, freezes: s.freezes + 1 });
          return true;
        },
        setScreenHours: (screenHours) => set({ screenHours }),
        logRule: (key, patch) => {
          const s = get();
          if (!s.active) return false;
          const d = today();
          const prev = d.log?.[key] ?? {};
          const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
          return commit(remeasure(s.active.arcId, s.active.start, { ...d, log: { ...d.log, [key]: next } }));
        },
        syncHealth: (h) => {
          health = h;
          const s = get();
          if (!s.active) return false;
          const d = today();
          const next = remeasure(s.active.arcId, s.active.start, d);
          if (next.rules.every((x, i) => x === d.rules[i]) && next.mission === d.mission) return false;
          return commit(next);
        },
        addArc: (arcId, mode) => {
          const s = get();
          if (!s.active) return get().startArc(arcId, mode);
          const parked: Run = { active: s.active, days: s.days, handled: s.handled, firstProofDay: s.firstProofDay };
          const others = [...s.others.filter((r) => r.active.arcId !== arcId), parked].slice(-(maxArcs(s.plan) - 1));
          set({ others });
          get().startArc(arcId, mode);
          set({ others });
        },
        switchArc: (arcId) => {
          const s = get();
          const target = s.others.find((r) => r.active.arcId === arcId);
          if (!target || !s.active) return;
          const parked: Run = { active: s.active, days: s.days, handled: s.handled, firstProofDay: s.firstProofDay };
          set({
            active: target.active,
            days: target.days,
            handled: target.handled,
            firstProofDay: target.firstProofDay,
            others: [...s.others.filter((r) => r.active.arcId !== arcId), parked],
          });
        },
        leaveArc: (arcId) => {
          const s = get();
          if (s.active?.arcId !== arcId) return set({ others: s.others.filter((r) => r.active.arcId !== arcId) });
          const [next, ...rest] = s.others;
          set(next ? { active: next.active, days: next.days, handled: next.handled, firstProofDay: next.firstProofDay, others: rest } : { active: null, days: {}, handled: {}, firstProofDay: null });
        },
        setAvatar: (avatar) => set({ avatar }),
        setHealthLinked: (healthLinked) => set({ healthLinked }),
        rememberHash: (hash) => set((s) => ({ proofHashes: [...s.proofHashes, hash].slice(-500) })),
        reset: () => set(initial),
      };
    },
    { name: 'okio', storage: createJSONStorage(() => AsyncStorage), version: 4,
      migrate: (p) => ({ ...initial, ...(p as object) }),
      onRehydrateStorage: () => (st) => {
        if (st && !st.seed) useArc.setState({ seed: `okio-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` });
      },
    },
  ),
);
