import { okio } from '@/theme';

/**
 * The app's colour is Okio's own: blue → violet → pink gradients on a white, black and grey base.
 * Kept as a hook so screens don't care where the palette comes from.
 * accent: ticks and active states. deep: text on soft. soft: tinted backgrounds. edge: highlights.
 */
const PALETTE = { accent: okio.blue, deep: okio.deep, soft: okio.mist, edge: okio.lilac, glowA: okio.sky, glowB: okio.pink };
export const accentFor = (_seed?: string) => PALETTE;
export type Accent = typeof PALETTE;
export const useAccent = (): Accent => PALETTE;
