import { describe, expect, it, vi } from 'vitest';

vi.mock('expo', () => ({ requireOptionalNativeModule: () => null }));
vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));
vi.mock('../../store/arc', () => ({ useArc: { getState: () => ({}), subscribe: () => () => {} } }));
vi.mock('../../data/arcs', () => ({ arcById: () => undefined }));

import { RISK_HOUR, setOkioImages, timeline } from '../widget';

const props = { arc: '75 Hard', day: 3, days: 75, streak: 2, rank: 'Starter', score: 40, left: 2, total: 6, rules: [], okio: '', okioDone: '' };
const at = (h: number) => new Date(2026, 11, 7, h, 0, 0);

describe('widget timeline (Duolingo-style)', () => {
  setOkioImages({ key: 'k', calm: 'calm.png', tired: 'tired.png', happy: 'happy.png' });

  it('shows a calm Okio now and schedules a tired one for the evening', () => {
    const e = timeline(props, at(10));
    expect(e).toHaveLength(2);
    expect(e[0].props.okio).toBe('calm.png');
    expect(e[1].date.getHours()).toBe(RISK_HOUR);
    expect(e[1].props.okio).toBe('tired.png');
  });
  it('is already tired late in the day', () => {
    expect(timeline(props, at(21)).map((x) => x.props.okio)).toEqual(['tired.png']);
  });
  it('is happy once the day is locked in, with nothing scheduled', () => {
    expect(timeline({ ...props, left: 0 }, at(10)).map((x) => x.props.okio)).toEqual(['happy.png']);
  });
});
