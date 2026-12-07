import { describe, expect, it, vi } from 'vitest';

vi.mock('@/store/arc', () => ({ useArc: () => ({}) }));
vi.mock('@/components/Mascot', () => ({}));
vi.mock('@/data/arcs', () => ({ arcById: () => undefined }));

import { FIRST_GLIMMER, WAITING_DIM, mascotState } from '../mascot';

const base = { arcLocked: 0, arcDays: 75, todayDone: false, atRisk: false, arcsFinished: 0 };

describe('mascotState', () => {
  it('starts every arc grey and calm', () => {
    expect(mascotState(base)).toMatchObject({ color: 0, mood: 'calm', bond: 0 });
  });
  it('is fully lit on the last day of the arc, whatever its length', () => {
    expect(mascotState({ ...base, arcDays: 7, arcLocked: 7, todayDone: true }).color).toBe(1);
    expect(mascotState({ ...base, arcDays: 30, arcLocked: 30, todayDone: true }).color).toBe(1);
    expect(mascotState({ ...base, arcDays: 75, arcLocked: 30, todayDone: true }).color).toBeCloseTo(0.4);
  });
  it('a 7-day detox lights up much faster than 75 Hard', () => {
    const detox = mascotState({ ...base, arcDays: 7, arcLocked: 3, todayDone: true }).color;
    const hard = mascotState({ ...base, arcDays: 75, arcLocked: 3, todayDone: true }).color;
    expect(detox).toBeGreaterThan(hard * 3);
  });
  it('waits dimmer until today is locked in, then lights up', () => {
    const waiting = mascotState({ ...base, arcDays: 30, arcLocked: 15 });
    expect(waiting.color).toBeCloseTo(0.5 * WAITING_DIM);
    expect(mascotState({ ...base, arcDays: 30, arcLocked: 15, todayDone: true }).color).toBeCloseTo(0.5);
  });
  it('day 1 locked already shows a glimmer', () => {
    expect(mascotState({ ...base, arcLocked: 1, todayDone: true }).color).toBe(FIRST_GLIMMER);
  });
  it('gets tired when the streak is at risk', () => {
    expect(mascotState({ ...base, atRisk: true }).mood).toBe('tired');
  });
  it('keeps sparkles from finished arcs', () => {
    expect(mascotState({ ...base, arcsFinished: 1 }).bond).toBeCloseTo(2 / 6);
    expect(mascotState({ ...base, arcsFinished: 5, todayDone: true }).bond).toBe(1);
  });
});
