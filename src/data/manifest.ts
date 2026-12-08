/**
 * Okio's content helpers: goals, affirmations, mantras, small steps, notes and notification copy, in the
 * person's language (see data/content). Written from what the research says works:
 * - Specific goals in your own words, with a "why" (Locke & Latham).
 * - Believable affirmations by default; big claims can backfire with low self-esteem (Wood et al. 2009).
 * - Picturing it done + an if-then backup plan beats positive fantasy alone (Oettingen; Gollwitzer).
 * Never a promise of outcomes, never blame, nothing about weight.
 */
import { currentLang, type Lang } from '../i18n';
import { en } from './content/en';
import { es } from './content/es';
import { fr } from './content/fr';
import { nl } from './content/nl';
import type { AreaId, Content, Kit } from './content/types';

export type { AreaId } from './content/types';

const CONTENT: Record<Lang, Content> = { en, es, fr, nl };
export const content = (lang: Lang = currentLang()) => CONTENT[lang];
export const kitOf = (area: AreaId, lang?: Lang): Kit => content(lang).kits[area] ?? content(lang).kits.selflove;

/** Kept for stored data from earlier versions; Okio now has one practice: your page. */
export type MethodId = 'scripting' | '369' | '55x5';
export type Slot = 'morning' | 'midday' | 'evening';
export const SLOTS: Slot[] = ['morning', 'midday', 'evening'];

export const AREA_IDS: AreaId[] = ['calm', 'confidence', 'career', 'money', 'love', 'selflove', 'study', 'body', 'friends', 'creative'];
/** Hick's law: six ready-made goals first, the rest behind "More". */
export const TOP_AREAS: AreaId[] = ['calm', 'confidence', 'career', 'money', 'love', 'selflove'];
export const areaLabel = (id: AreaId) => kitOf(id).label;

export type Goal = {
  id: string;
  area: AreaId;
  /** What you want, in your own words. */
  text: string;
  /** Why it matters to you (commitment grows when it is linked to what you value). */
  why?: string;
  /** The affirmations you chose or wrote for it (1–3). */
  affirmations: string[];
  /** Your life when this is real, written as if it already happened. */
  script?: string;
  /** Backup plan (WOOP): what could get in the way, and what you'll do then. */
  obstacle?: string;
  plan?: string;
  /** Your own smallest next step (else Okio suggests one). */
  step?: string;
  photo?: string;
  createdAt: string;
  achievedAt?: string;
};

export const FREE_GOALS = 2;
export const activeGoals = (goals: Goal[]) => goals.filter((g) => !g.achievedAt);

/** Words Okio won't turn into goals or reminders (diet culture, weight), in every language it speaks. */
const UNSAFE = /\b(skinny|thin(ner)?|lose weight|weight ?loss|kg|kilos?|lbs?|pounds|calories?|calor[ií]as?|fat|starv\w*|thigh gap|flat stomach|adelgazar|perder peso|delgad[ao]|maigrir|perdre du poids|mince|afvallen|gewicht verliezen|dun(ner)?)\b/i;
export const isUnsafeGoal = (s: string) => UNSAFE.test(s);

/** Affirmations to pick from for a goal: believable first unless you asked for bold. */
export const suggestAffirmations = (area: AreaId, bold: boolean): string[] => (bold ? kitOf(area).bold : kitOf(area).gentle).slice(0, 3);

/** Mantras: short (2–5 words) so they fit a notification or a lock screen at a glance. */
export function suggestMantras(area?: AreaId): string[] {
  const own = area ? kitOf(area).mantras : [];
  return [...new Set([...own, ...content().mantras])].slice(0, 3);
}

/** The goal Okio focuses on today: active goals take turns. */
export function goalOfDay(goals: Goal[], day: number): Goal | undefined {
  const a = activeGoals(goals);
  return a.length ? a[day % a.length] : undefined;
}

/** Today's affirmation: the next one from your goals, else a gentle default. */
export function affirmationOfDay(goals: Goal[], day: number): string {
  const all = activeGoals(goals).flatMap((g) => g.affirmations).filter(Boolean);
  return all.length ? all[day % all.length] : content().affirmation;
}

/** A small step for a goal: your own, or one Okio suggests for its area. */
export function moveFor(goal: Goal | undefined, day: number): string {
  if (!goal) return content().move;
  if (goal.step?.trim()) return goal.step.trim();
  const m = kitOf(goal.area).moves;
  return m[day % m.length];
}

/** Show the backup-plan nudge from day 3 (not at onboarding: too heavy before any reward). */
export const PLAN_FROM_DAY = 3;
export const needsPlan = (goal: Goal | undefined, day: number) => !!goal && day >= PLAN_FROM_DAY && !goal.plan?.trim();

/** The morning note from your future self. */
export function noteFromFuture(name: string, mantra: string, goal: Goal | undefined, affirmation: string, day: number): string {
  const n = content().note;
  const strip = (s: string) => s.trim().replace(/\.$/, '');
  const lines = [n.open];
  if (goal) lines.push(`${n.remember.replace('{g}', strip(goal.text))}${goal.why ? ` ${n.because.replace('{w}', strip(goal.why))}` : ''}`);
  lines.push(n.say.replace('{a}', affirmation));
  lines.push(n.move.replace('{s}', lower(moveFor(goal, day))));
  if (goal?.plan) lines.push(n.plan.replace('{p}', lower(goal.plan)));
  if (mantra) lines.push(`${mantra}.`);
  lines.push(`— ${name}`);
  return lines.join('\n\n');
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export type NoteCtx = { name: string; mantra: string; goals: Goal[]; day: number };

const fill = (s: string, c: NoteCtx) => {
  const g = goalOfDay(c.goals, c.day);
  return s
    .replace(/\{m\}/g, c.mantra || content().mantras[0])
    .replace(/\{g\}/g, g ? g.text.replace(/\.$/, '') : '')
    .replace(/\{n\}/g, c.name);
};

/** Notification copy: readable in five seconds, never blaming. One a day per page time. */
export function notificationText(slot: Slot, c: NoteCtx): string {
  const list = slot === 'evening' ? content().notify.evening : content().notify.morning;
  return fill(list[c.day % list.length], c);
}
export const comeBackText = (c: NoteCtx) => fill(content().comeBack, c);
export const worriesText = (n: number) => content().notify.worries.replace('{n}', String(n));
export const trialEndsText = () => content().trialEnds;

/** A different gentle line each day under the greeting. */
export const lineOfDay = (day: number) => content().lines[day % content().lines.length];

/** Length of one cycle: Okio is fully coloured on its last day. */
export const CYCLE_DAYS = 30;
