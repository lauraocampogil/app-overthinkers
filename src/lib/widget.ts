import { requireOptionalNativeModule } from 'expo';
import Constants from 'expo-constants';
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
  updateTimeline: (entries: { date: Date; props: ArcWidgetProps }[]) => void;
  getTimeline: () => Promise<{ date: Date; props: ArcWidgetProps }[]>;
};

let widget: WidgetApi | null = null;
let directory = '';
// A free Apple ID build has no widget extension and no App Group: leave the widget alone there.
const freeAppleId = !!(Constants.expoConfig?.extra as { freeAppleId?: boolean } | undefined)?.freeAppleId;
if (!freeAppleId && requireOptionalNativeModule('ExpoWidgets')) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    widget = require('../widgets/ArcWidget').default as WidgetApi;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const dir = (require('expo-widgets') as { widgetsDirectory?: string }).widgetsDirectory ?? '';
    directory = dir && !dir.startsWith('file://') ? `file://${dir}` : dir;
  } catch (e) {
    console.warn('[widget] not available', e);
  }
}

/** The folder both the app and the widget can read (empty in Expo Go / web). */
export const widgetDir = () => directory;

/** Okio's mood images for the widget, drawn by components/OkioSnapshot. */
type OkioImages = { key: string; calm?: string; tired?: string; happy?: string };
let images: OkioImages = { key: '' };
const listeners = new Set<() => void>();
export const okioImages = () => images;
export function setOkioImages(next: OkioImages) {
  images = next;
  listeners.forEach((l) => l());
}

/** Hour after which an unlocked day puts Okio (and the widget) in its tired mood. */
export const RISK_HOUR = 20;

/**
 * Timeline like Duolingo's widget: the right Okio now, and if today isn't locked in yet,
 * a tired Okio scheduled for the evening, so the widget changes even if the app stays closed.
 */
export function timeline(props: ArcWidgetProps, now = new Date()) {
  const done = props.arc !== '' && props.left === 0;
  const risk = new Date(now);
  risk.setHours(RISK_HOUR, 0, 0, 0);
  const late = now >= risk;
  const entries = [{ date: now, props: { ...props, okio: (done ? images.happy : late ? images.tired : images.calm) ?? '', okioDone: images.happy ?? '' } }];
  if (!done && !late && props.arc) entries.push({ date: risk, props: { ...props, okio: images.tired ?? '', okioDone: images.happy ?? '' } });
  return entries;
}

function snapshot(): ArcWidgetProps {
  const s = useArc.getState();
  const t = todayIso();
  if (!s.active) return { arc: '', day: 0, days: 0, streak: 0, rank: '', score: 0, left: 0, total: 0, rules: [], okio: images.calm ?? '', okioDone: '' };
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
    okio: '',
    okioDone: '',
  };
}

async function pullWidgetTicks() {
  if (!widget) return;
  try {
    const entries = await widget.getTimeline();
    // The entry showing now (later ones are scheduled, e.g. the evening one).
    const now = Date.now();
    const last = entries.filter((e) => new Date(e.date).getTime() <= now).pop() ?? entries[0];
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
        widget?.updateTimeline(timeline(snapshot()));
      } catch (e) {
        console.warn('[widget] update failed', e);
      }
    };
    void pullWidgetTicks().then(push);
    const unsub = useArc.subscribe(push);
    listeners.add(push);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && void pullWidgetTicks().then(push));
    return () => {
      unsub();
      listeners.delete(push);
      sub.remove();
    };
  }, []);
}
