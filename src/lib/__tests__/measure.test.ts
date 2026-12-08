import { describe, expect, it } from 'vitest';

import { measure, minWords, missionVerify, words } from '../measure';

const health = (p: Partial<{ steps: number; waterMl: number; workouts: { id: string; start: Date; minutes: number; outdoor: boolean | null; type: string }[] }>) => ({ steps: 0, waterMl: 0, workouts: [], ...p });
const w = (id: string, minutes: number, outdoor: boolean | null) => ({ id, start: new Date(), minutes, outdoor, type: 'run' });

describe('measure', () => {
  it('counts steps from Health', () => {
    expect(measure({ kind: 'steps', target: 10000 }, {}, health({ steps: 10400 })).done).toBe(true);
    expect(measure({ kind: 'steps', target: 10000 }, {}, health({ steps: 5000 })).progress).toBe(0.5);
  });
  it('75 Hard needs two 45-min workouts, one outdoors', () => {
    const v = { kind: 'workout', minutes: 45, count: 2, outdoor: true } as const;
    expect(measure(v, {}, health({ workouts: [w('a', 50, false), w('b', 46, true)] })).done).toBe(true);
    expect(measure(v, {}, health({ workouts: [w('a', 50, false), w('b', 46, false)] })).done).toBe(false);
    expect(measure(v, {}, health({ workouts: [w('a', 50, false), w('b', 30, true)] })).done).toBe(false);
    expect(measure(v, { outdoor: { a: true } }, health({ workouts: [w('a', 50, null), w('b', 46, null)] })).done).toBe(true);
  });
  it('water uses Health, or what was logged in Okio', () => {
    expect(measure({ kind: 'water', ml: 3000 }, {}, health({ waterMl: 3100 })).done).toBe(true);
    expect(measure({ kind: 'water', ml: 3000 }, { waterMl: 1500 }, null).progress).toBe(0.5);
  });
  it('reading needs a photo, a long enough summary and Okio saying yes', () => {
    const summary = Array(minWords(10)).fill('word').join(' ');
    const shot = { uri: 'p', at: '20:00', verdict: 'ok' as const };
    expect(measure({ kind: 'read', pages: 10 }, { photos: [shot], summary, verdict: 'ok' }).done).toBe(true);
    expect(measure({ kind: 'read', pages: 10 }, { photos: [shot], summary: 'too short', verdict: 'ok' }).done).toBe(false);
    expect(measure({ kind: 'read', pages: 10 }, { photos: [shot], summary, verdict: 'rejected' }).done).toBe(false);
  });
  it('meals: enough checked meals and none that broke the diet', () => {
    const ok = { uri: 'm', at: '12:00', verdict: 'ok' as const };
    expect(measure({ kind: 'meal', diet: '', meals: 2 }, { photos: [ok, ok] }).done).toBe(true);
    expect(measure({ kind: 'meal', diet: '', meals: 2 }, { photos: [ok, ok, { ...ok, verdict: 'rejected' }] }).done).toBe(false);
  });
  it('timer counts real seconds', () => {
    expect(measure({ kind: 'timer', minutes: 20, label: '' }, { timerSec: 1200 }).done).toBe(true);
    expect(measure({ kind: 'timer', minutes: 20, label: '' }, { timerSec: 600 }).progress).toBe(0.5);
  });
  it('wake photo must be before the deadline', () => {
    expect(measure({ kind: 'wake', by: '05:15' }, { photos: [{ uri: 'x', at: '05:02', verdict: 'ok' }] }).done).toBe(true);
    expect(measure({ kind: 'wake', by: '05:15' }, { photos: [{ uri: 'x', at: '05:40', verdict: 'ok' }] }).done).toBe(false);
  });
  it('honour needs a confirmation', () => {
    expect(measure({ kind: 'honour' }, { confirmedAt: '21:00' }).done).toBe(true);
  });
});

describe('helpers', () => {
  it('counts words', () => expect(words(" It's a book about habits ")).toBe(5));
  it('reads missions', () => {
    expect(missionVerify('Walk 10,000 steps.')).toEqual({ kind: 'steps', target: 10000 });
    expect(missionVerify('Stretch for 15 minutes.')).toMatchObject({ kind: 'timer', minutes: 15 });
    expect(missionVerify('Walk 30 minutes with no headphones.')).toMatchObject({ kind: 'workout', minutes: 30 });
    expect(missionVerify('Take a cold shower.')).toEqual({ kind: 'honour' });
  });
});
