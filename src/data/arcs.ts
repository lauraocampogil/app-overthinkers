/**
 * How a rule is measured. Nothing is a plain tick box unless it truly can't be measured (honour).
 *  steps / workout / water: read from Apple Health or Health Connect (Samsung Health syncs there).
 *  read / meal: camera photos (+ a summary for reading), checked by Okio's AI.
 *  timer: an in-app focus timer that only runs while the app is open.
 *  wake: a camera photo taken before a deadline. photo: a camera photo.
 *  honour: can't be measured by a phone (yet); you confirm it and your squad sees it.
 */
export type Verify =
  | { kind: 'steps'; target: number }
  | { kind: 'workout'; minutes: number; count?: number; outdoor?: boolean }
  | { kind: 'water'; ml: number }
  | { kind: 'read'; pages: number }
  | { kind: 'meal'; diet: string; meals: number }
  | { kind: 'timer'; minutes: number; label: string }
  | { kind: 'wake'; by: string }
  | { kind: 'photo'; label: string }
  | { kind: 'honour' };
export type Rule = { title: string; detail?: string; verify: Verify };
export type ArcCategory = '75' | 'detox' | 'focus' | 'season';
export type Arc = {
  id: string;
  name: string;
  days: number;
  level: 1 | 2 | 3;
  category: ArcCategory;
  pro: boolean;
  blurb: string;
  rules: Rule[];
  /** 75 Hard style: missing a day sends you back to day 1. */
  strict?: boolean;
  /** Seasonal arcs start for everyone on the same date (local, YYYY-MM-DD). */
  startsOn?: string;
  /** Detox-style arcs have one fixed mission per day instead of the general pool. */
  missions?: string[];
};

export const ARCS: Arc[] = [
  {
    id: '75hard', name: '75 Hard', days: 75, level: 3, category: '75', pro: true, strict: true,
    blurb: 'The original. Zero compromises. Miss one task and you restart at day 1.',
    rules: [
      { title: 'Two 45-min workouts', detail: 'One must be outdoors', verify: { kind: 'workout', minutes: 45, count: 2, outdoor: true } },
      { title: 'Follow a diet', detail: 'No cheat meals, no alcohol', verify: { kind: 'meal', diet: 'Your chosen diet. No cheat meals and no alcohol at all.', meals: 3 } },
      { title: 'Drink 1 gallon of water', detail: '3.8 litres', verify: { kind: 'water', ml: 3785 } },
      { title: 'Read 10 pages', detail: 'Non-fiction only', verify: { kind: 'read', pages: 10 } },
      { title: 'Progress photo', detail: 'Every single day', verify: { kind: 'photo', label: 'progress photo' } },
    ],
  },
  {
    id: '75medium', name: '75 Medium', days: 75, level: 2, category: '75', pro: true,
    blurb: 'Hard enough to change you, built to finish.',
    rules: [
      { title: 'One 45-min workout', detail: 'Any kind of training', verify: { kind: 'workout', minutes: 45 } },
      { title: 'Follow a diet', detail: 'One free meal a week', verify: { kind: 'meal', diet: 'Your chosen diet, with one free meal a week.', meals: 3 } },
      { title: 'Drink 3 litres of water', detail: 'Spread over the day', verify: { kind: 'water', ml: 3000 } },
      { title: 'Read 10 pages', detail: 'Any book', verify: { kind: 'read', pages: 10 } },
      { title: '10 min of mindfulness', detail: 'Meditate, journal or walk', verify: { kind: 'timer', minutes: 10, label: 'Mindfulness' } },
    ],
  },
  {
    id: '75soft', name: '75 Soft', days: 75, level: 1, category: '75', pro: false,
    blurb: 'The entry arc. Consistency over intensity.',
    rules: [
      { title: '45 min of movement', detail: 'One active-recovery day a week', verify: { kind: 'workout', minutes: 45 } },
      { title: 'Eat well', detail: 'Alcohol only on social occasions', verify: { kind: 'meal', diet: 'Eat well: whole foods, alcohol only on social occasions.', meals: 2 } },
      { title: 'Drink 3 litres of water', detail: 'Spread over the day', verify: { kind: 'water', ml: 3000 } },
      { title: 'Read 10 pages', detail: 'Any book', verify: { kind: 'read', pages: 10 } },
    ],
  },
  {
    id: 'monk30', name: 'Monk Mode', days: 30, level: 3, category: 'focus', pro: true,
    blurb: 'Disappear for 30 days. Come back different.',
    rules: [
      { title: 'No social media', detail: 'Messages only', verify: { kind: 'honour' } },
      { title: 'Up before 6:30', detail: 'Photo before 6:45', verify: { kind: 'wake', by: '06:45' } },
      { title: '4 hours of deep work', detail: 'Focus timer, in blocks', verify: { kind: 'timer', minutes: 240, label: 'Deep work' } },
      { title: 'Train for 45 min', detail: 'Any kind', verify: { kind: 'workout', minutes: 45 } },
      { title: 'Journal before bed', detail: 'Photo of the page', verify: { kind: 'photo', label: 'journal page' } },
    ],
  },
  {
    id: 'detox7', name: 'Dopamine Detox', days: 7, level: 2, category: 'detox', pro: false,
    blurb: 'Seven days, seven missions. Reset your brain.',
    rules: [
      { title: 'No short-form video', detail: 'TikTok, Reels, Shorts', verify: { kind: 'honour' } },
      { title: 'Phone out of the bedroom', detail: 'Photo of where it charges', verify: { kind: 'photo', label: 'phone charging outside the bedroom' } },
      { title: '20 min outside', detail: 'A 20-min walk in Health', verify: { kind: 'workout', minutes: 20, outdoor: true } },
    ],
    missions: [
      'Delete TikTok for 24 hours.',
      'Grayscale your phone all day.',
      'No screens after 21:00.',
      'Eat every meal without your phone.',
      'Walk 30 minutes with no headphones.',
      'Leave your phone at home for one outing.',
      'Screen time under 2 hours.',
    ],
  },
  {
    id: '5am', name: '5AM Club', days: 30, level: 2, category: 'focus', pro: true,
    blurb: 'Own the morning before the world wakes up.',
    rules: [
      { title: 'Up by 5:00', detail: 'Photo before 5:15', verify: { kind: 'wake', by: '05:15' } },
      { title: '20 min of exercise', detail: 'Move first', verify: { kind: 'workout', minutes: 20 } },
      { title: '20 min of planning', detail: 'Focus timer + photo of your plan', verify: { kind: 'timer', minutes: 20, label: 'Planning' } },
      { title: '20 min of learning', detail: 'Focus timer', verify: { kind: 'timer', minutes: 20, label: 'Learning' } },
    ],
  },
  {
    id: 'read30', name: 'Reading Arc', days: 30, level: 1, category: 'focus', pro: true,
    blurb: 'Twenty pages a day. A book a week.',
    rules: [
      { title: 'Read 20 pages', detail: 'Photo of your page + summary', verify: { kind: 'read', pages: 20 } },
      { title: 'No phone for the first hour', detail: 'After waking', verify: { kind: 'honour' } },
      { title: 'Save one line you liked', detail: 'Photo of the line', verify: { kind: 'photo', label: 'the line you liked' } },
    ],
  },
  {
    id: 'jan', name: 'January Arc', days: 31, level: 2, category: 'season', pro: false, startsOn: '2027-01-01',
    blurb: 'Everyone starts January 1. One global leaderboard.',
    rules: [
      { title: 'Workout of the day', detail: 'Dropped at 6:00 each morning', verify: { kind: 'workout', minutes: 30 } },
      { title: 'Read 10 pages', detail: 'Any book', verify: { kind: 'read', pages: 10 } },
      { title: 'No alcohol', detail: 'All month', verify: { kind: 'honour' } },
      { title: 'In bed by 23:30', detail: 'Phone off', verify: { kind: 'honour' } },
    ],
  },
];

export const MISSIONS = [
  'No social media before noon.',
  'Take a cold shower.',
  'Walk 10,000 steps.',
  'Text someone you have not spoken to in a year.',
  'Cook dinner from scratch.',
  'One hour with your phone in another room.',
  'Write down three things you are proud of.',
  'Go to bed 30 minutes earlier than yesterday.',
  'Clean your room before 10:00.',
  'No sugar today.',
  'Read outside for 20 minutes.',
  'Plan tomorrow before 21:00.',
  'Delete one app you waste time on.',
  'Train somewhere new.',
  'No music on your commute.',
  'Do the task you have been avoiding first.',
  'Drink nothing but water.',
  'Stretch for 15 minutes.',
  'Compliment a stranger.',
  'Write a letter to yourself for the last day.',
];

export const arcById = (id: string) => ARCS.find((a) => a.id === id);
