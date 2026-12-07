export type Rule = { title: string; detail?: string };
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
      { title: 'Two 45-min workouts', detail: 'One must be outdoors' },
      { title: 'Follow a diet', detail: 'No cheat meals, no alcohol' },
      { title: 'Drink 1 gallon of water', detail: '3.8 litres' },
      { title: 'Read 10 pages', detail: 'Non-fiction only' },
      { title: 'Progress photo', detail: 'Every single day' },
    ],
  },
  {
    id: '75medium', name: '75 Medium', days: 75, level: 2, category: '75', pro: true,
    blurb: 'Hard enough to change you, built to finish.',
    rules: [
      { title: 'One 45-min workout', detail: 'Any kind of training' },
      { title: 'Follow a diet', detail: 'One free meal a week' },
      { title: 'Drink 3 litres of water', detail: 'Spread over the day' },
      { title: 'Read 10 pages', detail: 'Any book' },
      { title: '10 min of mindfulness', detail: 'Meditate, journal or walk' },
    ],
  },
  {
    id: '75soft', name: '75 Soft', days: 75, level: 1, category: '75', pro: false,
    blurb: 'The entry arc. Consistency over intensity.',
    rules: [
      { title: '45 min of movement', detail: 'One active-recovery day a week' },
      { title: 'Eat well', detail: 'Alcohol only on social occasions' },
      { title: 'Drink 3 litres of water', detail: 'Spread over the day' },
      { title: 'Read 10 pages', detail: 'Any book' },
    ],
  },
  {
    id: 'monk30', name: 'Monk Mode', days: 30, level: 3, category: 'focus', pro: true,
    blurb: 'Disappear for 30 days. Come back different.',
    rules: [
      { title: 'No social media', detail: 'Messages only' },
      { title: 'Up before 6:30', detail: 'Proof within 15 min' },
      { title: '4 hours of deep work', detail: 'Phone in another room' },
      { title: 'Train for 45 min', detail: 'Any kind' },
      { title: 'Journal before bed', detail: 'One page' },
    ],
  },
  {
    id: 'detox7', name: 'Dopamine Detox', days: 7, level: 2, category: 'detox', pro: false,
    blurb: 'Seven days, seven missions. Reset your brain.',
    rules: [
      { title: 'No short-form video', detail: 'TikTok, Reels, Shorts' },
      { title: 'Phone out of the bedroom', detail: 'Charge it elsewhere' },
      { title: '20 min outside', detail: 'No headphones' },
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
      { title: 'Up by 5:00', detail: 'Proof photo before 5:15' },
      { title: '20 min of exercise', detail: 'Move first' },
      { title: '20 min of planning', detail: 'Write the day down' },
      { title: '20 min of learning', detail: 'Read, course or practice' },
    ],
  },
  {
    id: 'read30', name: 'Reading Arc', days: 30, level: 1, category: 'focus', pro: true,
    blurb: 'Twenty pages a day. A book a week.',
    rules: [
      { title: 'Read 20 pages', detail: 'Photo of your page' },
      { title: 'No phone for the first hour', detail: 'After waking' },
      { title: 'Save one line you liked', detail: 'In your notes' },
    ],
  },
  {
    id: 'jan', name: 'January Arc', days: 31, level: 2, category: 'season', pro: false, startsOn: '2027-01-01',
    blurb: 'Everyone starts January 1. One global leaderboard.',
    rules: [
      { title: 'Workout of the day', detail: 'Dropped at 6:00 each morning' },
      { title: 'Read 10 pages', detail: 'Any book' },
      { title: 'No alcohol', detail: 'All month' },
      { title: 'In bed by 23:30', detail: 'Phone off' },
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
