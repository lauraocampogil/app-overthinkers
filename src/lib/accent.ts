import { useMemo } from 'react';

import { mascotTraits } from '@/components/Mascot';
import { useOkio } from '@/store/okio';

/**
 * Each person's app takes the colour of their own Okio: the same palette its mascot will light up in.
 * accent: buttons, rings, ticks. deep: text on soft. soft: tinted backgrounds. edge: highlights.
 */
export function accentFor(seed: string) {
  const p = mascotTraits(seed || 'okio').palette;
  return { accent: p.mid, deep: p.core, soft: p.rim, edge: p.edge, glowA: p.a, glowB: p.b };
}
export type Accent = ReturnType<typeof accentFor>;

export function useAccent(): Accent {
  const seed = useOkio((s) => s.seed);
  return useMemo(() => accentFor(seed), [seed]);
}
