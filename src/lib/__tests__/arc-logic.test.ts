import { describe, expect, it } from 'vitest';

import { arcById } from '../../data/arcs';
import { addDays, dayNumber, emptyDay, isComplete, missedDay, missionFor, progress, rollReward, stepsLeft, streak, type DayLog } from '../arc-logic';

const soft = arcById('75soft')!;
const detox = arcById('detox7')!;
const done = (): DayLog => ({ rules: soft.rules.map(() => true), mission: true, proof: 'file://p.jpg', done: true });

describe('days', () => {
  it('counts the arc day from the start date', () => {
    expect(dayNumber(soft, '2026-12-01', '2026-12-01')).toBe(1);
    expect(dayNumber(soft, '2026-12-01', '2026-12-12')).toBe(12);
    expect(dayNumber(detox, '2026-12-01', '2026-12-20')).toBe(7);
  });
  it('crosses month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });
});

describe('completion', () => {
  it('needs every rule, the mission and the proof', () => {
    const d = emptyDay(soft);
    expect(stepsLeft(d)).toBe(6);
    d.rules = d.rules.map(() => true);
    d.mission = true;
    expect(isComplete(d)).toBe(false);
    d.proof = 'file://x.jpg';
    expect(isComplete(d)).toBe(true);
    expect(progress(d)).toBe(1);
  });
});

describe('streak', () => {
  const start = '2026-12-01';
  const days: Record<string, DayLog> = {};
  for (let i = 0; i < 11; i++) days[addDays(start, i)] = done();

  it('counts back from yesterday while today is open', () => {
    expect(streak({ ...days, '2026-12-12': emptyDay(soft) }, start, '2026-12-12')).toBe(11);
  });
  it('includes today once it is done', () => {
    expect(streak({ ...days, '2026-12-12': done() }, start, '2026-12-12')).toBe(12);
  });
  it('stops at a missed day and never counts before the start', () => {
    const gap = { ...days, '2026-12-06': emptyDay(soft) };
    expect(streak(gap, start, '2026-12-12')).toBe(5);
    expect(streak(days, '2026-12-05', '2026-12-12')).toBe(7);
  });
});

describe('missed day', () => {
  it('flags an open yesterday inside the arc only', () => {
    expect(missedDay({}, '2026-12-01', '2026-12-05', {})).toBe('2026-12-04');
    expect(missedDay({}, '2026-12-05', '2026-12-05', {})).toBeNull();
    expect(missedDay({ '2026-12-04': done() }, '2026-12-01', '2026-12-05', {})).toBeNull();
    expect(missedDay({}, '2026-12-01', '2026-12-05', { '2026-12-04': true })).toBeNull();
  });
});

describe('missions and rewards', () => {
  it('gives detox arcs their own mission per day', () => {
    expect(missionFor(detox, 1)).toBe(detox.missions![0]);
    expect(missionFor(detox, 8)).toBe(detox.missions![0]);
  });
  it('rolls each kind of reward', () => {
    expect(rollReward({ owned: [], n: 12, arcDays: 75, roll: 0.1, pick: 0 })).toEqual({ kind: 'badge', badge: 'Early bird' });
    expect(rollReward({ owned: [], n: 12, arcDays: 75, roll: 0.5 })).toEqual({ kind: 'freeze' });
    expect(rollReward({ owned: [], n: 12, arcDays: 75, roll: 0.7, squadmate: 'Inès' })).toEqual({ kind: 'squad', from: 'Inès' });
    expect(rollReward({ owned: [], n: 15, arcDays: 75, roll: 0.95 })).toEqual({ kind: 'progress', percent: 20, left: 60 });
  });
});
