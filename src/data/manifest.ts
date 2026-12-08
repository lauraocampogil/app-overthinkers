/**
 * Okio's content: methods, alter-ego traits, what people work towards, prompts and notification copy.
 * Written as reflection and small actions, never as a promise of outcomes ("write like your future self,
 * act like her"). No copy blames or guilts; nothing about weight.
 */

export type MethodId = '369' | 'scripting' | '55x5' | 'gratitude';
export type Method = { id: MethodId; name: string; blurb: string; pro: boolean };

export const METHODS: Method[] = [
  { id: 'scripting', name: 'Scripting', blurb: 'Each morning, write your day as if it already happened, in her voice.', pro: false },
  { id: '369', name: '369', blurb: 'Your affirmation 3 times in the morning, 6 in the afternoon, 9 at night. Write it once, tap for the rest.', pro: true },
  { id: '55x5', name: '55 × 5', blurb: 'One affirmation, 55 times a day, five days in a row. Write it once, tap for the rest.', pro: true },
  { id: 'gratitude', name: 'Gratitude', blurb: 'Three things every evening. Train your eyes to see what is already good.', pro: true },
];
export const methodById = (id: MethodId) => METHODS.find((m) => m.id === id) ?? METHODS[0];

/** How many times the affirmation is written per slot, for rep-based methods. */
export function repsFor(method: MethodId, slot: Slot): number {
  if (method === '369') return slot === 'morning' ? 3 : slot === 'midday' ? 6 : 9;
  if (method === '55x5') return slot === 'morning' ? 55 : 0;
  return 0;
}

export const AREAS = ['Self-love', 'Confidence', 'Money', 'Career', 'Love', 'Feeling good in my body', 'School', 'Friendships', 'Calm'] as const;

/** Words Okio won't turn into affirmations or reminders (diet culture, weight). */
const UNSAFE = /\b(skinny|thin(ner)?|lose weight|weight ?loss|kg|kilos?|lbs?|pounds|calories?|fat|starv\w*|thigh gap|flat stomach)\b/i;
export const isUnsafeGoal = (s: string) => UNSAFE.test(s);
export type Area = (typeof AREAS)[number];

export const TRAITS = [
  'wakes up early',
  'is confident',
  'is financially free',
  'is soft but disciplined',
  'trains every day',
  'speaks up',
  'protects her peace',
  'finishes what she starts',
  'is magnetic',
  'reads every day',
  'never chases, attracts',
  'is calm under pressure',
];

export type Slot = 'morning' | 'midday' | 'evening';
export const SLOTS: Slot[] = ['morning', 'midday', 'evening'];
export const SLOT_LABEL: Record<Slot, string> = { morning: 'Morning', midday: 'Midday', evening: 'Evening' };

/** Times offered for each reminder. */
export const REMINDER_TIMES: Record<Slot, string[]> = {
  morning: ['07:00', '07:30', '08:00', '08:30', '09:00', '10:00'],
  midday: ['12:00', '13:00', '14:00', '15:00', '16:00'],
  evening: ['20:00', '21:00', '21:30', '22:00', '23:00'],
};

export type AlterEgo = { name: string; traits: string[]; areas: string[]; vision: string };

/** Today's affirmation, built from the alter ego (present tense, first person). */
const FIRST_PERSON: Record<string, string> = {
  'wakes up early': 'I wake up early and I like it',
  'is confident': 'I am confident in who I am',
  'is financially free': 'Money comes to me easily and I keep it well',
  'is soft but disciplined': 'I am soft with myself and disciplined with my goals',
  'trains every day': 'I move my body every day',
  'speaks up': 'My voice matters and I use it',
  'protects her peace': 'I protect my peace',
  'finishes what she starts': 'I finish what I start',
  'is magnetic': 'I am magnetic',
  'reads every day': 'I learn something every day',
  'never chases, attracts': 'I don\'t chase, I attract',
  'is calm under pressure': 'I stay calm under pressure',
};

/** Today's affirmation, built from the alter ego (present tense, first person). */
export function affirmationFor(ego: AlterEgo, day: number): string {
  const t = ego.traits.length ? ego.traits[day % ego.traits.length] : '';
  const line = FIRST_PERSON[t] ?? (t ? `I am someone who ${t.replace(/^is /, 'is ')}` : 'I show up for myself');
  return `${line}.`;
}

/** Small actions "she" would take, picked per day from her traits. */
const ACTIONS: Record<string, string[]> = {
  'wakes up early': ['Set tomorrow\'s alarm 15 minutes earlier and put the phone across the room.'],
  'is confident': ['Say one thing out loud today you would usually keep to yourself.', 'Walk into one room today like you belong there.'],
  'is financially free': ['Check your bank balance without flinching and write one money goal.', 'Skip one purchase today and move the money to savings.'],
  'is soft but disciplined': ['Do the hard task first, then something gentle for you.'],
  'trains every day': ['Move for 20 minutes, any way you like.'],
  'speaks up': ['Ask the question you have been holding back.'],
  'protects her peace': ['Mute one account that makes you feel less than.', 'Say no to one thing you don\'t want to do.'],
  'finishes what she starts': ['Finish one small thing you left open this week.'],
  'is magnetic': ['Give someone a sincere compliment today.'],
  'reads every day': ['Read 10 pages before scrolling tonight.'],
  'never chases, attracts': ['Put your energy into your own goal for one hour, not into someone else.'],
  'is calm under pressure': ['Take five slow breaths before your next hard moment.'],
};
const GENERIC_ACTIONS = ['Do one thing today that future you will thank you for.', 'Drink a glass of water and tidy one corner of your room.', 'Write down the one thing that would make today a win, and do it.'];

export function actionFor(ego: AlterEgo, day: number): string {
  const pool = ego.traits.flatMap((t) => ACTIONS[t] ?? []);
  const all = pool.length ? pool : GENERIC_ACTIONS;
  return all[day % all.length];
}

/** Morning prompts per method. */
export function morningPrompt(method: MethodId, ego: AlterEgo): string {
  const n = ego.name || 'she';
  switch (method) {
    case 'scripting': return `Write today as if it already happened. How did ${n} move through it?`;
    case '369': return 'Write your affirmation once, slowly. Then tap to repeat it 3 times, saying it in your head.';
    case '55x5': return 'Write your affirmation once. Then tap 55 times, saying it in your head each time.';
    case 'gratitude': return `What is ${n} looking forward to today?`;
  }
}

/** A short note "from her" for the morning, built from the vision and today's affirmation. */
export function noteFromHer(ego: AlterEgo, day: number): string {
  const vision = ego.vision.trim();
  return [
    'Hey, it\'s me.',
    vision ? `Remember why we're doing this: ${vision.replace(/^by [^,]+,?\s*/i, '').replace(/\.$/, '')}.` : 'Remember: small steps, every day.',
    `Today, say it like you mean it: "${affirmationFor(ego, day)}"`,
    `And one small move: ${actionFor(ego, day).charAt(0).toLowerCase()}${actionFor(ego, day).slice(1)}`,
    `— ${ego.name || 'Future you'}`,
  ].join('\n\n');
}

/** Notification copy in the alter ego's voice: short, curious, never blaming. {n} = alter ego name, {a} = today's action. */
const COPY: Record<Slot, string[]> = {
  morning: [
    '{n} left you a note for today.',
    'Good morning. {n} wrote you something.',
    'Two minutes before your phone takes the day: what does today look like for {n}?',
    'New note from {n}. Open it before anything else.',
  ],
  midday: [
    'One minute. What would {n} do right now?',
    'A small move, from {n}: {a}',
    'Midday. {n} is still with you. {a}',
    'Quick one: did you do the thing? {a}',
  ],
  evening: [
    'Before you sleep: what went well today?',
    'Three good things from today. {n} wants to hear them.',
    'Close the day gently. Write it down, let it go.',
    'What did you notice today that you\'d like more of?',
  ],
};

/** After two quiet days: no guilt, just an open door. */
export const COME_BACK = 'No rush. {n} is still here when you come back.';

export function notificationText(slot: Slot, ego: AlterEgo, day: number): string {
  const list = COPY[slot];
  return list[day % list.length].replace(/\{n\}/g, ego.name || 'Future you').replace(/\{a\}/g, actionFor(ego, day));
}

/** Length of one cycle: Okio is fully coloured on its last day. */
export const CYCLE_DAYS = 30;

/** Shown in the app and the store listing. */
export const DISCLAIMER = "Okio is a reflection and habits journal, not a medical or psychological treatment. If you're having a hard time, talk to someone you trust or a professional.";
