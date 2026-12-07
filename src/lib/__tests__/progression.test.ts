import { describe, expect, it } from 'vitest';

import { arcScore, gemForDay, projection, questsFor, rankFor } from '../progression';

describe('arc score', () => {
  const empty = { rules: [false, false, false, false], mission: false, proof: null, done: false };
  const full = { rules: [true, true, true, true], mission: true, proof: 'x', done: true };
  it('goes from 0 to 100', () => {
    expect(arcScore(empty, 0, 75)).toBe(0);
    expect(arcScore(full, 21, 75)).toBe(100);
  });
  it('rewards consistency even before today starts', () => {
    expect(arcScore(empty, 21, 75)).toBe(30);
    expect(arcScore(empty, 7, 7)).toBe(30);
  });
});

describe('ranks', () => {
  it('climbs with locked days and reports the next step', () => {
    expect(rankFor(0)).toMatchObject({ name: 'Rookie', next: 'Starter', toNext: 3 });
    expect(rankFor(7)).toMatchObject({ name: 'Locked In', next: 'Disciplined', toNext: 14 });
    expect(rankFor(200)).toMatchObject({ name: 'Legend', next: null, progress: 1 });
  });
});

describe('gems, quests, projection', () => {
  it('drops gems on milestone days only', () => {
    expect(gemForDay(7)?.name).toBe('Quartz');
    expect(gemForDay(8)).toBeNull();
  });
  it('gives two different quests per day', () => {
    const [a, b] = questsFor(12);
    expect(a).not.toBe(b);
  });
  it('turns daily hours into years', () => {
    expect(projection(5)).toEqual({ yearsOnPhone: 13, yearsBack: 5 });
  });
});
