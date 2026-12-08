import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { colors, radius } from '@/theme';

/**
 * Patterns for colour blocks, like the references: sparkle stars (Okio's manifestation motif), big
 * soft waves, diagonal hatching and rings. Drawn in black or white at low opacity, clipped to the block.
 */
export type PatternKind = 'stars' | 'waves' | 'hatch' | 'rings' | 'dots';

const STARS = [
  { x: 0.08, y: 0.2, s: 14 }, { x: 0.3, y: 0.08, s: 8 }, { x: 0.55, y: 0.86, s: 12 }, { x: 0.86, y: 0.72, s: 16 },
  { x: 0.7, y: 0.14, s: 10 }, { x: 0.18, y: 0.78, s: 9 }, { x: 0.42, y: 0.42, s: 7 }, { x: 0.94, y: 0.32, s: 8 },
];
const DOTS = [
  { x: 0.22, y: 0.36 }, { x: 0.62, y: 0.3 }, { x: 0.78, y: 0.92 }, { x: 0.36, y: 0.92 }, { x: 0.9, y: 0.06 }, { x: 0.05, y: 0.55 },
];

/** A four-point sparkle centred at (x, y). */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r} C${x + r * 0.18} ${y - r * 0.18} ${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} C${x + r * 0.18} ${y + r * 0.18} ${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} C${x - r * 0.18} ${y + r * 0.18} ${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} C${x - r * 0.18} ${y - r * 0.18} ${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`;

/** The pattern's shapes for a W×H canvas (used by Pattern and by Okio's blob blocks). */
export function patternShapes(kind: PatternKind, W: number, H: number, light?: boolean) {
  const ink = light ? colors.white : colors.ink;
  return (
    <>
        {kind === 'stars' ? (
          <>
            {STARS.map((p, i) => (
              <Path key={i} d={sparkle(p.x * W, p.y * H, p.s)} fill={ink} opacity={light ? 0.5 : 0.22} />
            ))}
            {DOTS.map((p, i) => (
              <Circle key={i} cx={p.x * W} cy={p.y * H} r={3} fill={ink} opacity={light ? 0.4 : 0.18} />
            ))}
          </>
        ) : null}
        {kind === 'waves' ? (
          <>
            <Path d={`M-40 ${H * 0.95} C ${W * 0.25} ${H * 0.55}, ${W * 0.55} ${H * 1.15}, ${W + 40} ${H * 0.45}`} stroke={colors.white} strokeWidth={34} fill="none" opacity={0.45} strokeLinecap="round" />
            <Path d={`M${W * 0.45} -40 C ${W * 0.6} ${H * 0.3}, ${W * 1.05} ${H * 0.1}, ${W + 40} ${H * 0.3}`} stroke={colors.white} strokeWidth={22} fill="none" opacity={0.3} strokeLinecap="round" />
          </>
        ) : null}
        {kind === 'hatch' ? (
          <>
            {Array.from({ length: 16 }, (_, i) => (
              <Line key={i} x1={W * 0.55 + i * 22} y1={-10} x2={W * 0.55 + i * 22 - 160} y2={H + 10} stroke={ink} strokeWidth={6} opacity={light ? 0.35 : 0.12} />
            ))}
          </>
        ) : null}
        {kind === 'dots' ? (
          <>
            {Array.from({ length: Math.ceil(W / 22) * Math.ceil(H / 22) }, (_, i) => {
              const cols = Math.ceil(W / 22);
              const x = (i % cols) * 22 + 11;
              const y = Math.floor(i / cols) * 22 + 11;
              return x > W * 0.45 ? <Circle key={i} cx={x} cy={y} r={2.6} fill={ink} opacity={light ? 0.35 : 0.16} /> : null;
            })}
          </>
        ) : null}
        {kind === 'rings' ? (
          <>
            {[60, 110, 160, 210].map((r) => (
              <Circle key={r} cx={W * 0.95} cy={H * 0.1} r={r} stroke={ink} strokeWidth={10} fill="none" opacity={light ? 0.35 : 0.12} />
            ))}
          </>
        ) : null}
    </>
  );
}

export function Pattern({ kind, light, style, rounded = radius.lg }: { kind: PatternKind; light?: boolean; style?: ViewStyle; rounded?: number }) {
  const W = 400;
  const H = 300;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: rounded, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        {patternShapes(kind, W, H, light)}
      </Svg>
    </View>
  );
}
