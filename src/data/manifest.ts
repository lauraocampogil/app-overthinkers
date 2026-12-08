/**
 * Okio's content: goals, affirmations, mantras, small moves, backup plans and notification copy.
 * Gender-neutral everywhere (you name your "future self"). Written from what the research says works:
 * - Specific goals in your own words, with a "why", beat vague ones (Locke & Latham).
 * - Believable affirmations by default: big claims like "I am lovable" can make people with low
 *   self-esteem feel worse (Wood, Perunovic & Lee, 2009). "Bold" stays one tap away.
 * - Manifesting (picturing it done) + a backup plan ("if X, then I'll Y") beats positive fantasy alone
 *   (Oettingen's mental contrasting + Gollwitzer's implementation intentions, MCII / WOOP).
 * - Gratitude works best when it doesn't become a chore, so one good thing is enough.
 * Never a promise of outcomes, never blame, nothing about weight.
 */

export type MethodId = 'scripting' | '369' | '55x5';
export type Method = { id: MethodId; name: string; blurb: string; pro: boolean };

export const METHODS: Method[] = [
  { id: 'scripting', name: 'Scripting', blurb: 'Each morning, write one goal as if it already happened.', pro: false },
  { id: '369', name: '369', blurb: 'Your affirmation 3 times in the morning, 6 at midday, 9 at night. Write it once, tap for the rest.', pro: true },
  { id: '55x5', name: '55 × 5', blurb: 'One affirmation 55 times a morning, five days in a row. Write it once, tap for the rest.', pro: true },
];
export const methodById = (id: MethodId) => METHODS.find((m) => m.id === id) ?? METHODS[0];

export type Slot = 'morning' | 'midday' | 'evening';
export const SLOTS: Slot[] = ['morning', 'midday', 'evening'];
export const SLOT_LABEL: Record<Slot, string> = { morning: 'Manifest', midday: 'One move', evening: 'Close the day' };
export const SLOT_TIME: Record<Slot, string> = { morning: 'Morning', midday: 'Midday', evening: 'Evening' };

/** How many times the affirmation is repeated per slot, for rep-based methods. */
export function repsFor(method: MethodId, slot: Slot): number {
  if (method === '369') return slot === 'morning' ? 3 : slot === 'midday' ? 6 : 9;
  if (method === '55x5') return slot === 'morning' ? 55 : 0;
  return 0;
}

/** Times offered for each reminder. */
export const REMINDER_TIMES: Record<Slot, string[]> = {
  morning: ['07:00', '07:30', '08:00', '08:30', '09:00', '10:00'],
  midday: ['12:00', '13:00', '14:00', '15:00', '16:00'],
  evening: ['20:00', '21:00', '21:30', '22:00', '23:00'],
};

/* ───────────── Goals ───────────── */

export type AreaId = 'confidence' | 'money' | 'career' | 'love' | 'body' | 'calm' | 'study' | 'friends' | 'creative' | 'selflove';

type Kit = {
  label: string;
  /** Placeholder for "what do you want?" */
  example: string;
  bold: string[];
  gentle: string[];
  mantras: string[];
  moves: string[];
  obstacles: string[];
  plans: string[];
};

export const KIT: Record<AreaId, Kit> = {
  confidence: {
    label: 'Confidence',
    example: 'Speak up in every team meeting',
    bold: ['I am confident and my voice matters.', 'I walk into every room like I belong there.', 'I trust myself completely.'],
    gentle: ["I'm becoming someone who speaks up.", "I'm allowed to take up space.", "Every time I try, I trust myself a little more."],
    mantras: ['Steady and seen', 'I belong here', 'Brave, not perfect'],
    moves: ['Say one thing out loud today you would usually keep to yourself.', 'Ask the question you have been holding back.', 'Walk into one room today slowly, shoulders back.'],
    obstacles: ['I overthink what to say', 'I feel like I will sound stupid'],
    plans: ['If I start overthinking, then I say the first sentence anyway.', 'If I feel stupid, then I remind myself: brave, not perfect.'],
  },
  money: {
    label: 'Money',
    example: 'Save €3,000 by summer',
    bold: ['Money comes to me easily and I keep it well.', 'I am a magnet for good opportunities.', 'I am financially free.'],
    gentle: ["I'm learning to take care of my money.", 'Every euro I save is a vote for my future.', "I'm becoming someone who is calm about money."],
    mantras: ['Calm, clear, abundant', 'Small steps, full savings', 'I choose my future'],
    moves: ['Move a small amount into savings today, even €5.', 'Check your balance without flinching and write one money goal.', 'Skip one purchase today and note what you kept.'],
    obstacles: ['I buy things when I feel low', 'I avoid looking at my account'],
    plans: ['If I want to buy something on a low day, then I wait 24 hours.', 'If I avoid my account, then I open it for 60 seconds every Sunday.'],
  },
  career: {
    label: 'Career',
    example: 'Land my first job in design',
    bold: ['I am great at what I do and people see it.', 'The right opportunities find me.', 'I am building the career I want.'],
    gentle: ["I'm getting better at my work every week.", 'One application at a time, I am moving forward.', "I'm becoming someone who finishes what they start."],
    mantras: ['Build, ship, repeat', 'Doors are opening', 'Focused and ready'],
    moves: ['Send one application or one message to someone in your field.', 'Spend 25 minutes on the most important task first.', 'Update one line of your CV or portfolio.'],
    obstacles: ['I get rejections and lose motivation', 'I scroll instead of starting'],
    plans: ['If I get a rejection, then I send one more application the same day.', 'If I reach for my phone, then I start a 10-minute timer on the task instead.'],
  },
  love: {
    label: 'Love',
    example: 'Feel secure and loved in my relationship',
    bold: ['I am worthy of deep, easy love.', 'I attract people who are good for me.', 'Love comes to me naturally.'],
    gentle: ["I'm learning to choose people who choose me back.", 'I deserve kindness, starting with my own.', "I'm becoming someone who feels safe being myself."],
    mantras: ['Soft and secure', 'I choose what chooses me', 'Open heart, clear eyes'],
    moves: ['Send a kind message to someone you love, no reason needed.', 'Say one honest need out loud today.', 'Do one thing alone today that you would do on a perfect date.'],
    obstacles: ['I overthink their replies', 'I say yes when I mean no'],
    plans: ['If I start overthinking a reply, then I put my phone away for an hour.', 'If I feel a yes I don\'t mean, then I say "let me think about it".'],
  },
  body: {
    label: 'Feeling good in my body',
    example: 'Move my body 4 times a week and feel strong',
    bold: ['I feel strong and at home in my body.', 'I am full of energy.', 'My body is on my side.'],
    gentle: ["I'm learning to listen to my body.", 'I move because it feels good, not to punish myself.', "I'm becoming someone who takes care of themselves."],
    mantras: ['Strong and kind', 'Move, breathe, glow', 'My body is home'],
    moves: ['Move for 20 minutes, any way you like.', 'Drink a big glass of water and step outside for 5 minutes.', 'Go to bed 20 minutes earlier tonight.'],
    obstacles: ['I am too tired after work', 'I skip when the plan feels too big'],
    plans: ['If I feel too tired, then I do just 10 minutes.', 'If the plan feels too big, then I put my shoes on and walk around the block.'],
  },
  calm: {
    label: 'Calm',
    example: 'Feel calm and in control during busy weeks',
    bold: ['I am calm, clear and in control.', 'Peace is my natural state.', 'Nothing can shake my centre.'],
    gentle: ['I can take one breath before I react.', "I'm learning that I don't have to do everything today.", "I'm becoming someone who protects their peace."],
    mantras: ['Calm, clear, unstoppable', 'One thing at a time', 'Breathe, then begin'],
    moves: ['Take five slow breaths before your next hard moment.', 'Write down the one thing that would make today a win, then do only that.', 'Put your phone in another room for one hour.'],
    obstacles: ['My to-do list overwhelms me', 'I check my phone first thing'],
    plans: ['If my list overwhelms me, then I pick one task and hide the rest.', 'If I reach for my phone in the morning, then I open Okio first.'],
  },
  study: {
    label: 'School & studies',
    example: 'Pass all my exams in June',
    bold: ['I learn fast and remember what matters.', 'I am ready for every exam.', 'I am a brilliant student.'],
    gentle: ['Every study session makes me a bit more ready.', "I'm learning that I can understand hard things.", "I'm becoming someone who studies a little every day."],
    mantras: ['Focus is my power', 'Little by little, then all at once', 'Ready, steady, done'],
    moves: ['Study for 25 minutes with your phone in another room.', 'Explain one thing you learned to yourself out loud.', 'Make tomorrow\'s study plan in 3 lines.'],
    obstacles: ['I procrastinate until the night before', 'I give up when it gets hard'],
    plans: ['If I procrastinate, then I do just one 25-minute block.', 'If it gets hard, then I write down what I don\'t get and ask someone.'],
  },
  friends: {
    label: 'Friendships',
    example: 'Make two close friends in my new city',
    bold: ['People love being around me.', 'I attract real, kind friends.', 'I am easy to connect with.'],
    gentle: ["I'm learning to reach out first.", 'The right people are glad I exist.', "I'm becoming someone who shows up for friends."],
    mantras: ['Warm and open', 'My people are near', 'Reach out, lean in'],
    moves: ['Message one person you miss.', 'Say yes to one plan this week.', 'Ask someone a real question and listen.'],
    obstacles: ['I wait for others to text first', 'I cancel when I feel tired'],
    plans: ['If I am waiting for a text, then I send one first.', 'If I want to cancel, then I go for just one hour.'],
  },
  creative: {
    label: 'Creativity',
    example: 'Finish and share my first short film',
    bold: ['I am a creative person and ideas flow to me.', 'My work deserves to be seen.', 'I make things that matter.'],
    gentle: ["I'm allowed to make imperfect things.", 'Every small piece I make counts.', "I'm becoming someone who creates every week."],
    mantras: ['Make, don\'t wait', 'Done is beautiful', 'Play first, polish later'],
    moves: ['Make something for 20 minutes, no judging.', 'Share one work in progress with someone.', 'Write down three ideas without editing them.'],
    obstacles: ['I wait to feel inspired', 'Perfectionism stops me from sharing'],
    plans: ['If I wait for inspiration, then I start a 20-minute timer anyway.', 'If I want it perfect, then I share the "good enough" version.'],
  },
  selflove: {
    label: 'Self-love',
    example: 'Talk to myself like I talk to my best friend',
    bold: ['I love and accept myself fully.', 'I am enough, exactly as I am.', 'I am proud of who I am.'],
    gentle: ["I'm learning to be on my own side.", 'I can be kind to myself even on hard days.', "I'm becoming someone who believes in themselves."],
    mantras: ['Gentle and proud', 'I am on my side', 'Kind, always'],
    moves: ['Write down one thing you did well today.', 'Do one small thing just for you.', 'Mute one account that makes you feel less than.'],
    obstacles: ['I compare myself on social media', 'I am harsh with myself after mistakes'],
    plans: ['If I start comparing, then I close the app and write one thing I like about me.', 'If I make a mistake, then I ask what I would tell a friend.'],
  },
};

export const AREAS = (Object.keys(KIT) as AreaId[]).map((id) => ({ id, label: KIT[id].label }));
/** Hick's law: show the six most common first, the rest behind "More". */
export const TOP_AREAS: AreaId[] = ['confidence', 'money', 'career', 'love', 'calm', 'selflove'];
export const areaLabel = (id: AreaId) => KIT[id]?.label ?? 'Goal';

export type Goal = {
  id: string;
  area: AreaId;
  /** What you want, in your own words. */
  text: string;
  /** Why it matters to you (commitment grows when it is linked to what you value). */
  why?: string;
  /** The affirmations you chose or wrote for it (1–3). */
  affirmations: string[];
  /** Manifestation: your life when this is real, written as if it already happened. */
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

/** Words Okio won't turn into goals or reminders (diet culture, weight). */
const UNSAFE = /\b(skinny|thin(ner)?|lose weight|weight ?loss|kg|kilos?|lbs?|pounds|calories?|fat|starv\w*|thigh gap|flat stomach)\b/i;
export const isUnsafeGoal = (s: string) => UNSAFE.test(s);

/** Affirmations to pick from for a goal: believable first unless you asked for bold. */
export function suggestAffirmations(area: AreaId, bold: boolean): string[] {
  const k = KIT[area];
  return bold ? k.bold.slice(0, 3) : k.gentle.slice(0, 3);
}

/** Mantras: short (2–5 words) so they fit a notification or a lock screen at a glance. */
export function suggestMantras(area?: AreaId): string[] {
  const own = area ? KIT[area].mantras : [];
  const general = ['Calm, clear, unstoppable', 'One step at a time', 'I am becoming', 'Soft but strong', 'It is already mine'];
  return [...new Set([...own, ...general])].slice(0, 3);
}

/** The goal Okio focuses on today: active goals take turns. */
export function goalOfDay(goals: Goal[], day: number): Goal | undefined {
  const a = activeGoals(goals);
  return a.length ? a[day % a.length] : undefined;
}

/** Today's affirmation: the next one from your goals (yours first), else a gentle default. */
export function affirmationOfDay(goals: Goal[], day: number): string {
  const all = activeGoals(goals).flatMap((g) => g.affirmations).filter(Boolean);
  if (all.length) return all[day % all.length];
  return "I'm becoming someone who shows up for themselves.";
}

/** Today's small move: your own next step, or one Okio suggests for the goal's area. */
export function moveFor(goal: Goal | undefined, day: number): string {
  if (!goal) return 'Do one thing today that future you will thank you for.';
  if (goal.step?.trim()) return goal.step.trim();
  const m = KIT[goal.area].moves;
  return m[day % m.length];
}

export function morningPrompt(method: MethodId, goal?: Goal): string {
  if (method === '369') return 'Write your affirmation once, slowly. Then tap to repeat it 3 times, saying it in your head.';
  if (method === '55x5') return 'Write your affirmation once. Then tap 55 times, saying it in your head each time.';
  return goal ? 'Write it as if it already happened.' : 'Write today as if it already went the way you wanted.';
}

/** Show the backup-plan nudge from day 3 (not at onboarding: too heavy before any reward). */
export const PLAN_FROM_DAY = 3;
export const needsPlan = (goal: Goal | undefined, day: number) => !!goal && day >= PLAN_FROM_DAY && !goal.plan?.trim();

/** The morning note from your future self: mantra, goal, affirmation, one move, and the backup plan. */
export function noteFromFuture(name: string, mantra: string, goal: Goal | undefined, affirmation: string, day: number): string {
  const lines = ["Hey, it's you. A little further ahead."];
  if (goal) lines.push(`Remember what we're doing this for: ${goal.text.replace(/\.$/, '')}.${goal.why ? ` Because ${goal.why.replace(/^because\s*/i, '').replace(/\.$/, '')}.` : ''}`);
  lines.push(`Say it today like you mean it: "${affirmation}"`);
  lines.push(`One small move: ${lower(moveFor(goal, day))}`);
  if (goal?.plan) lines.push(`And if it gets hard: ${lower(goal.plan)}`);
  if (mantra) lines.push(`${mantra}.`);
  lines.push(`— ${name || 'Future you'}`);
  return lines.join('\n\n');
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Notification copy: readable in five seconds, always with the mantra or something concrete (the goal,
 * the move), never blaming. {m} mantra, {g} goal, {a} move, {f} affirmation, {n} future-self name.
 */
const COPY: Record<Slot, string[]> = {
  morning: [
    '{m}. Today: {g}',
    '{n} left you a note for today.',
    'Before the scroll: write "{g}" as if it already happened.',
    '"{f}" Open Okio and say it once.',
  ],
  midday: ['One small move: {a}', '{m}. Did you do the thing? {a}', 'One minute for {g}: {a}', 'Midday check: {a}'],
  evening: ['One good thing from today?', 'Close the day: one sign you got closer to {g}.', '{m}. What went well today?', 'Write it down, let it go. One good thing is enough.'],
};

/** After two quiet days: no guilt, just an open door. */
export const COME_BACK = 'No rush. {m}. Your goals are still here when you come back.';

export type NoteCtx = { name: string; mantra: string; goals: Goal[]; day: number };

export function notificationText(slot: Slot, c: NoteCtx): string {
  const g = goalOfDay(c.goals, c.day);
  const list = COPY[slot];
  return fill(list[c.day % list.length], c, g);
}
export const comeBackText = (c: NoteCtx) => fill(COME_BACK, c, goalOfDay(c.goals, c.day));

function fill(t: string, c: NoteCtx, g?: Goal) {
  return t
    .replace(/\{m\}/g, c.mantra || 'One step at a time')
    .replace(/\{g\}/g, g ? g.text.replace(/\.$/, '') : 'your goal')
    .replace(/\{a\}/g, moveFor(g, c.day))
    .replace(/\{f\}/g, affirmationOfDay(c.goals, c.day))
    .replace(/\{n\}/g, c.name || 'Future you');
}

/** Human greeting by time of day, with a different line each day. */
const LINES = ['Future you is already proud.', 'Small steps still count.', 'Soft and steady wins.', 'You are closer than you think.', 'One minute is enough today.', 'Today is yours.', 'Breathe. Then begin.'];
export function greeting(name: string, day: number, hour = new Date().getHours()) {
  const part = hour < 5 ? 'Late night' : hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening';
  return { title: `${part}, ${name || 'you'}.`, line: LINES[day % LINES.length] };
}

/** Length of one cycle: Okio is fully coloured on its last day. */
export const CYCLE_DAYS = 30;

/** Shown in the app and the store listing. */
export const DISCLAIMER = "Okio is a reflection and habits journal, not a medical or psychological treatment. If you're having a hard time, talk to someone you trust or a professional.";
