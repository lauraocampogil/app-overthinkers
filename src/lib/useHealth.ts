import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useArc } from '@/store/arc';

import { available, connect, readDay, type DayHealth } from './health';

/** Shared across screens: one read feeds Today, the rule sheets and the store. */
let last: DayHealth | null = null;
let connected = false;
const subs = new Set<() => void>();

async function refresh() {
  if (!available()) return;
  last = await readDay();
  useArc.getState().syncHealth(last);
  subs.forEach((f) => f());
}

/** Today's Health numbers; re-read on focus, every minute while open, and right after connecting. */
export function useHealth() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    // Linked before: permissions are remembered by the system, so this doesn't prompt again.
    if (!connected && useArc.getState().healthLinked && available()) {
      connect().then((ok) => {
        connected = ok;
        if (ok) refresh();
      });
    } else if (connected) refresh();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && connected && refresh());
    const timer = setInterval(() => connected && refresh(), 60_000);
    return () => {
      subs.delete(f);
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  const link = useCallback(async () => {
    connected = await connect();
    useArc.getState().setHealthLinked(connected);
    if (connected) await refresh();
    subs.forEach((f) => f());
    return connected;
  }, []);
  return { data: last, available: available(), connected, connect: link, refresh };
}
