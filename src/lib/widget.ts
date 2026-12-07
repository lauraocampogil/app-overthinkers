import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { arcById } from '../data/arcs';
import { useArc } from '../store/arc';
import type { ArcWidgetProps } from '../widgets/ArcWidget';
import { arcScore, rankFor } from './progression';
import { dayNumber, emptyDay, stepsLeft, streak, todayIso } from './arc-logic';

/**
 * Keeps the home-screen widget in step with today, and brings back rules ticked on the widget.
 * Widgets only exist in a development or store build; in Expo Go every call here is a no-op.
 */
type WidgetApi = {
  updateSnapshot: (p: ArcWidgetProps) => void;
  getTimeline: () => Promise<{ date: Date; props: ArcWidgetProps }[]>;
};

let widget: WidgetApi | null = null;
if (requireOptionalNativeModule('ExpoWidgets')) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    widget = require('../widgets/ArcWidget').default as WidgetApi;
  } catch (e) {
    console.warn('[widget] not available', e);
  }
}

function snapshot(): ArcWidgetProps {
  const s = useArc.getState();
  const t = todayIso();
  if (!s.active) return { arc: '', day: 0, days: 0, streak: 0, rank: '', score: 0, left: 0, total: 0, rules: [] };
  const arc = arcById(s.active.arcId)!;
  const d = s.days[t] ?? emptyDay(arc);
  return {
    arc: arc.name,
    day: dayNumber(arc, s.active.start, t),
    days: arc.days,
    streak: streak(s.days, s.active.start, t),
    rank: rankFor(Object.values(s.days).filter((x) => x.done).length).name,
    score: arcScore(d, streak(s.days, s.active.start, t), arc.days),
    left: stepsLeft(d),
    total: arc.rules.length + 2,
    rules: arc.rules.map((r, i) => ({ i, title: r.title, done: d.rules[i] })),
  };
}

async function pullWidgetTicks() {
  if (!widget) return;
  try {
    const entries = await widget.getTimeline();
    const last = entries[entries.length - 1];
    if (!last) return;
    const s = useArc.getState();
    if (!s.active) return;
    const arc = arcById(s.active.arcId)!;
    const d = s.days[todayIso()] ?? emptyDay(arc);
    last.props.rules.forEach((r) => {
      if (d.rules[r.i] !== r.done) s.toggleRule(r.i);
    });
  } catch {
    // widget timeline unavailable: nothing to bring back
  }
}

export function useWidgetSync() {
  useEffect(() => {
    if (!widget) return;
    const push = () => {
      try {
        widget?.updateSnapshot(snapshot());
      } catch (e) {
        console.warn('[widget] update failed', e);
      }
    };
    void pullWidgetTicks().then(push);
    const unsub = useArc.subscribe(push);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && void pullWidgetTicks().then(push));
    return () => {
      unsub();
      sub.remove();
    };
  }, []);
}
