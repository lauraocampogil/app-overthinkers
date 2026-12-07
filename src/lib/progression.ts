/**
 * Progression borrowed from the two best apps in the category:
 *  - Opal: a daily score (Focus Score → Arc Score), collectible gems at milestones, a shocking projection in onboarding.
 *  - Finch: something that grows with your effort (the bird → your rank), a soft currency (rainbow stones → embers)
 *    spent on cosmetics, small daily quests, and a gentle tone.
 */
import type { DayLog } from './arc-logic';

/** 0–100 for today: half from today's progress, the rest from consistency (streak) and proof. */
export function arcScore(d: DayLog, streak: number, arcDays: number) {
  const total = d.rules.length + 2;
  const doneSteps = d.rules.filter(Boolean).length + (d.mission ? 1 : 0) + (d.proof ? 1 : 0);
  const today = (doneSteps / total) * 60;
  const consistency = Math.min(1, streak / Math.min(arcDays, 21)) * 30;
  const proof = d.proof ? 10 : 0;
  return Math.round(Math.min(100, today + consistency + proof));
}

/** Ranks grow with every day locked in, across all arcs (Finch's bird growing up). */
export const RANKS = [
  { at: 0, name: 'Rookie' },
  { at: 3, name: 'Starter' },
  { at: 7, name: 'Locked In' },
  { at: 21, name: 'Disciplined' },
  { at: 45, name: 'Relentless' },
  { at: 75, name: 'Monk' },
  { at: 150, name: 'Legend' },
] as const;

export function rankFor(lockedDays: number) {
  let i = 0;
  RANKS.forEach((r, j) => {
    if (lockedDays >= r.at) i = j;
  });
  const next = RANKS[i + 1];
  return {
    index: i,
    name: RANKS[i].name,
    next: next?.name ?? null,
    toNext: next ? next.at - lockedDays : 0,
    progress: next ? (lockedDays - RANKS[i].at) / (next.at - RANKS[i].at) : 1,
  };
}

/** Gems for arc milestones (Opal's collectible gems). */
export const GEMS = [
  { day: 1, name: 'Spark' },
  { day: 7, name: 'Quartz' },
  { day: 14, name: 'Onyx' },
  { day: 21, name: 'Obsidian' },
  { day: 30, name: 'Sapphire' },
  { day: 50, name: 'Ruby' },
  { day: 75, name: 'Diamond' },
] as const;
export const gemForDay = (n: number) => GEMS.find((g) => g.day === n) ?? null;

/** Embers (Finch's rainbow stones): earned for every step, spent in the shop. */
export const EMBERS = { rule: 2, mission: 5, proof: 5, lock: 10, quest: 8 } as const;

export type Theme = { id: string; name: string; price: number; fill: string; accent: string };
export const THEMES: Theme[] = [
  { id: 'classic', name: 'Classic', price: 0, fill: '#0A0A0A', accent: '#0A0A0A' },
  { id: 'ember', name: 'Ember', price: 120, fill: '#FF5B1F', accent: '#FF5B1F' },
  { id: 'ocean', name: 'Deep Ocean', price: 160, fill: '#1F4BFF', accent: '#1F4BFF' },
  { id: 'forest', name: 'Forest', price: 160, fill: '#1E7A4C', accent: '#1E7A4C' },
  { id: 'gold', name: 'Gold', price: 300, fill: '#B8912F', accent: '#B8912F' },
];
export const FREEZE_PRICE = 150;

/** Two small side quests a day, the same for the whole squad (Finch's daily quests). */
export const QUESTS = [
  'Send a flame to someone in your squad',
  'Post your proof before 9:00',
  'Tick your first rule before noon',
  'Read your mission out loud',
  'Drink a glass of water right now',
  'Put your phone in another room for 30 min',
  'Write one sentence about why you started',
  'Walk 10 minutes after lunch',
] as const;
export function questsFor(dayIndex: number) {
  const a = (dayIndex * 3) % QUESTS.length;
  const b = (a + 5) % QUESTS.length;
  return [QUESTS[a], QUESTS[b]];
}

/** Onboarding projection (Opal's "years on your phone"): daily hours → years over the next 60 years. */
export function projection(hoursPerDay: number) {
  const yearsOnPhone = Math.round((hoursPerDay * 365 * 60) / (24 * 365));
  const yearsBack = Math.max(1, Math.round(yearsOnPhone * 0.35));
  return { yearsOnPhone, yearsBack };
}
