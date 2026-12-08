import { requireOptionalNativeModule } from 'expo';
import Constants from 'expo-constants';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { affirmationOfDay, CYCLE_DAYS } from '../data/manifest';
import { t as tr } from '../i18n';
import { useOkio } from '../store/okio';
import type { ArcWidgetProps } from '../widgets/ArcWidget';
import { todayIso } from './dates';
import { cycleDay, journalDone, streak, todayStep } from './ritual';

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

/** The widget shows a calm Okio, and a happy one once today counts (no sad or tired faces). */
export function timeline(props: ArcWidgetProps, now = new Date()) {
  const done = props.arc !== '' && props.left < props.total;
  return [{ date: now, props: { ...props, okio: (done ? images.happy : images.calm) ?? '', okioDone: images.happy ?? '' } }];
}

function snapshot(): ArcWidgetProps {
  const s = useOkio.getState();
  const t = todayIso();
  const e = s.entries[t] ?? {};
  const day = cycleDay(s.cycleStart, t);
  return {
    arc: s.mantra || 'Okio',
    day,
    days: CYCLE_DAYS,
    streak: streak(s.entries, t),
    rank: affirmationOfDay(s.goals, day),
    score: 0,
    left: (journalDone(e) ? 0 : 1) + (todayStep(e) && !todayStep(e)?.done ? 1 : 0),
    total: todayStep(e) ? 2 : 1,
    rules: [
      { i: 0, title: tr('page.morning'), done: journalDone(e) },
      ...(todayStep(e) ? [{ i: 1, title: todayStep(e)!.text, done: !!todayStep(e)!.done }] : []),
    ],
    okio: '',
    okioDone: '',
  };
}

/** Today's step is the only thing that can be ticked from the widget. */
async function pullWidgetTicks() {
  if (!widget) return;
  try {
    const entries = await widget.getTimeline();
    const now = Date.now();
    const last = entries.filter((x) => new Date(x.date).getTime() <= now).pop() ?? entries[0];
    const mid = last?.props.rules.find((r) => r.i === 1);
    const s = useOkio.getState();
    const step = todayStep(s.entries[todayIso()] ?? {});
    if (mid?.done && step && !step.done) s.write((x) => ({ ...x, journal: { ...x.journal, morning: { ...x.journal?.morning, step: { ...step, done: true } } } }));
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
    const unsub = useOkio.subscribe(push);
    listeners.add(push);
    const sub = AppState.addEventListener('change', (st) => st === 'active' && void pullWidgetTicks().then(push));
    return () => {
      unsub();
      listeners.delete(push);
      sub.remove();
    };
  }, []);
}
