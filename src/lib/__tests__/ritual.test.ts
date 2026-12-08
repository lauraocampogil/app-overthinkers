import { describe, expect, it } from 'vitest';

import {
  activeGoals,
  affirmationOfDay,
  goalOfDay,
  isUnsafeGoal,
  moveFor,
  needsPlan,
  noteFromFuture,
  notificationText,
  suggestAffirmations,
  suggestMantras,
  type Goal,
} from '../../data/manifest';
import { daysOnGoal, dayDone, fullDay, signs, slotDone, streak, type Entry } from '../ritual';

const goal = (p: Partial<Goal> = {}): Goal => ({
  id: 'g1',
  area: 'career',
  text: 'Land my first job in design',
  affirmations: ["I'm getting better at my work every week."],
  createdAt: '2026-12-01',
  ...p,
});

describe('rituals', () => {
  it('manifesting needs a real sentence (8+ words)', () => {
    expect(slotDone({ morning: { text: 'I got it' } }, 'morning', 'scripting')).toBe(false);
    expect(slotDone({ morning: { text: 'It happened. I signed the contract and I feel so proud' } }, 'morning', 'scripting')).toBe(true);
  });

  it('369 needs the right number of reps', () => {
    expect(slotDone({ morning: { reps: ['a', 'a'] } }, 'morning', '369')).toBe(false);
    expect(slotDone({ morning: { reps: ['a', 'a', 'a'] } }, 'morning', '369')).toBe(true);
  });

  it('closing the day needs one good thing or one sign, not three', () => {
    expect(slotDone({ evening: { gratitude: ['', '', ''] } }, 'evening', 'scripting')).toBe(false);
    expect(slotDone({ evening: { gratitude: ['Coffee with Sara'] } }, 'evening', 'scripting')).toBe(true);
    expect(slotDone({ evening: { sign: 'A recruiter replied' } }, 'evening', 'scripting')).toBe(true);
  });

  it('one ritual is enough; all three is a full day', () => {
    const e: Entry = { midday: { done: true } };
    expect(dayDone(e, 'scripting')).toBe(true);
    expect(fullDay(e, 'scripting')).toBe(false);
  });

  it('counts the streak back from today', () => {
    const entries = { '2026-12-06': { done: true }, '2026-12-07': { done: true }, '2026-12-08': { done: true } };
    expect(streak(entries, '2026-12-08')).toBe(3);
  });
});

describe('goals', () => {
  it('rotates the focus goal and skips achieved ones', () => {
    const goals = [goal(), goal({ id: 'g2', text: 'Save €3,000', area: 'money' }), goal({ id: 'g3', achievedAt: '2026-12-05' })];
    expect(activeGoals(goals)).toHaveLength(2);
    expect(goalOfDay(goals, 0)?.id).toBe('g1');
    expect(goalOfDay(goals, 1)?.id).toBe('g2');
  });

  it('uses your own affirmations and your own next step first', () => {
    expect(affirmationOfDay([goal()], 3)).toBe("I'm getting better at my work every week.");
    expect(moveFor(goal({ step: 'Email Studio K' }), 1)).toBe('Email Studio K');
    expect(moveFor(goal(), 0)).toMatch(/\w/);
  });

  it('suggests believable affirmations first, bold on request', () => {
    expect(suggestAffirmations('confidence', false)[0]).toMatch(/^I'm becoming|^I'm allowed|^Every/);
    expect(suggestAffirmations('confidence', true)[0]).toMatch(/^I am|^I walk|^I trust/);
    expect(suggestAffirmations('confidence', false)).toHaveLength(3);
  });

  it('keeps mantras short', () => {
    for (const m of suggestMantras('calm')) expect(m.split(/\s+/).length).toBeLessThanOrEqual(5);
  });

  it('asks for a backup plan from day 3 only, and only once', () => {
    expect(needsPlan(goal(), 1)).toBe(false);
    expect(needsPlan(goal(), 3)).toBe(true);
    expect(needsPlan(goal({ plan: 'If I get a rejection, then I apply again' }), 5)).toBe(false);
  });

  it('counts the days you worked on a goal and logs the signs', () => {
    const entries: Record<string, Entry> = {
      '2026-12-07': { morning: { goalId: 'g1', text: 'x' }, evening: { sign: 'Portfolio feedback' } },
      '2026-12-08': { midday: { goalId: 'g1', done: true } },
      '2026-12-09': { midday: { goalId: 'g1', done: false } },
    };
    expect(daysOnGoal(entries, 'g1')).toBe(2);
    expect(signs(entries)[0].text).toBe('Portfolio feedback');
  });

  it('flags weight goals', () => {
    expect(isUnsafeGoal('lose weight by summer')).toBe(true);
    expect(isUnsafeGoal('feel strong in my body')).toBe(false);
  });
});

describe('copy', () => {
  it('the note mentions the goal, the plan and is signed, gender-neutral', () => {
    const note = noteFromFuture('Future Laura', 'Calm, clear, unstoppable', goal({ plan: 'If I get a rejection, then I apply again.' }), 'I am ready.', 0);
    expect(note).toContain('Land my first job in design');
    expect(note).toContain('if I get a rejection');
    expect(note).toMatch(/— Future Laura$/);
    expect(note).not.toMatch(/\b(she|her)\b/i);
  });

  it('notifications carry the mantra or something concrete, and never blame', () => {
    const ctx = { name: 'Future Laura', mantra: 'Calm, clear, unstoppable', goals: [goal()] };
    for (let d = 0; d < 8; d++) {
      for (const slot of ['morning', 'midday', 'evening'] as const) {
        const t = notificationText(slot, { ...ctx, day: d });
        expect(t).not.toMatch(/\{|\}|missed|failed|lazy|\b(she|her)\b/i);
      }
    }
    expect(notificationText('morning', { ...ctx, day: 0 })).toContain('Calm, clear, unstoppable');
  });
});
