import { describe, expect, it, vi } from 'vitest';

vi.mock('@/store/arc', () => ({ useArc: () => ({}) }));
vi.mock('@/components/Mascot', () => ({}));

import { FULL_COLOUR_DAYS, mascotState } from '../mascot';

describe('mascotState', () => {
  it('starts grey and calm', () => {
    expect(mascotState(0, false, false)).toMatchObject({ color: 0, mood: 'calm' });
  });
  it('gains colour with locked days, full at three weeks', () => {
    expect(mascotState(7, false, false).color).toBeCloseTo(7 / FULL_COLOUR_DAYS);
    expect(mascotState(40, false, false).color).toBe(1);
  });
  it('is happy once today is locked, tired when the streak is at risk', () => {
    expect(mascotState(3, true, true).mood).toBe('happy');
    expect(mascotState(3, false, true).mood).toBe('tired');
  });
  it('sparkles grow with rank and cap at 1', () => {
    expect(mascotState(0, false, false).bond).toBe(0);
    expect(mascotState(500, false, false).bond).toBe(1);
  });
});
