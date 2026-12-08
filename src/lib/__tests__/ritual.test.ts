import { describe, expect, it } from 'vitest';

import { affirmationFor, actionFor, notificationText } from '../../data/manifest';

import { dayDone, fullDay, lockedInCycle, slotDone, streak, type Entry } from '../ritual';
import { isUnsafeGoal, noteFromHer } from '../../data/manifest';

const ego = { name: 'Lola 2.0', traits: ['wakes up early', 'never chases, attracts'], areas: ['Career'], vision: '' };
const three = ['a', 'b', 'c'];

describe('rituals', () => {
  it('scripting morning needs a real paragraph', () => {
    expect(slotDone({ morning: { text: 'ok' } }, 'morning', 'scripting')).toBe(false);
    expect(slotDone({ morning: { text: 'I woke up early, trained, and nailed the interview at noon today.' } }, 'morning', 'scripting')).toBe(true);
  });
  it('369 needs 3, 6 and 9 reps', () => {
    expect(slotDone({ morning: { reps: ['x', 'x', 'x'] } }, 'morning', '369')).toBe(true);
    expect(slotDone({ midday: { done: true, reps: ['x', 'x'] } }, 'midday', '369')).toBe(false);
    expect(slotDone({ evening: { gratitude: three, reps: Array(9).fill('x') } }, 'evening', '369')).toBe(true);
  });
  it('one ritual counts the day, all three make a full day', () => {
    const e: Entry = { morning: { text: 'I am calm and focused and I finished my project today.' }, midday: { done: true }, evening: { gratitude: three } };
    expect(fullDay(e, 'scripting')).toBe(true);
    expect(dayDone({ evening: { gratitude: three } }, 'scripting')).toBe(true);
    expect(fullDay({ evening: { gratitude: three } }, 'scripting')).toBe(false);
    expect(dayDone({ evening: { gratitude: ['a', '', 'c'] } }, 'scripting')).toBe(false);
  });
  it('counts streaks and cycle days', () => {
    const entries = { '2026-12-06': { done: true }, '2026-12-07': { done: true }, '2026-12-08': {} };
    expect(streak(entries, '2026-12-08')).toBe(2);
    expect(lockedInCycle(entries, '2026-12-07')).toBe(1);
  });
});

describe('alter ego copy', () => {
  it('flags diet-culture goals', () => {
    expect(isUnsafeGoal('By summer I am skinny')).toBe(true);
    expect(isUnsafeGoal('By summer I feel strong and calm')).toBe(false);
  });
  it('writes a morning note signed by her', () => {
    expect(noteFromHer({ ...ego, vision: 'By summer 2027, I run my own studio.' }, 0)).toContain('— Lola 2.0');
  });
  it('writes affirmations in the first person', () => {
    expect(affirmationFor(ego, 0)).toBe('I wake up early and I like it.');
    expect(affirmationFor(ego, 1)).toBe("I don't chase, I attract.");
  });
  it('fills notifications with her name and an action', () => {
    expect(notificationText('midday', ego, 0)).toContain('Lola 2.0');
    expect(notificationText('midday', ego, 1)).toContain(actionFor(ego, 1));
    for (let d = 0; d < 8; d++) expect(notificationText('evening', ego, d)).not.toMatch(/miss|skip|tired|sad/i);
  });
});
