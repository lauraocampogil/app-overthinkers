import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { colors, okio } from '@/theme';

import { patternShapes, type PatternKind } from './pattern';

/**
 * Okio's signature shape: a block whose edges wobble gently like the mascot's own body. Rounded
 * rectangle + a slow wave along the perimeter, the same for a given `seed` so each block keeps its
 * shape. The pattern is clipped to the shape.
 */
export function blobPath(w: number, h: number, r = 28, amp = 4, seed = 1) {
  const pts: [number, number][] = [];
  const N = 160;
  const straightW = Math.max(0, w - 2 * r);
  const straightH = Math.max(0, h - 2 * r);
  const arc = (Math.PI / 2) * r;
  const per = 2 * straightW + 2 * straightH + 4 * arc;
  // Walk the rounded rectangle; push each point outward along its normal by a soft wave.
  const at = (d: number): [number, number, number, number] => {
    let x = 0, y = 0, nx = 0, ny = 0;
    const segs: [number, (u: number) => [number, number, number, number]][] = [
      [straightW, (u) => [r + u, 0, 0, -1]],
      [arc, (u) => { const a = -Math.PI / 2 + u / r; return [w - r + r * Math.cos(a), r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
      [straightH, (u) => [w, r + u, 1, 0]],
      [arc, (u) => { const a = u / r; return [w - r + r * Math.cos(a), h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
      [straightW, (u) => [w - r - u, h, 0, 1]],
      [arc, (u) => { const a = Math.PI / 2 + u / r; return [r + r * Math.cos(a), h - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
      [straightH, (u) => [0, h - r - u, -1, 0]],
      [arc, (u) => { const a = Math.PI + u / r; return [r + r * Math.cos(a), r + r * Math.sin(a), Math.cos(a), Math.sin(a)]; }],
    ];
    let rest = d;
    for (const [len, f] of segs) {
      if (rest <= len) {
        [x, y, nx, ny] = f(rest);
        return [x, y, nx, ny];
      }
      rest -= len;
    }
    return [r, 0, 0, -1];
  };
  const waves = Math.max(5, Math.round(per / 140));
  for (let i = 0; i < N; i++) {
    const d = (i / N) * per;
    const [x, y, nx, ny] = at(d);
    const k = amp * Math.sin((i / N) * Math.PI * 2 * waves + seed) + amp * 0.4 * Math.sin((i / N) * Math.PI * 2 * (waves + 2) - seed * 2);
    pts.push([x + nx * (k - amp), y + ny * (k - amp)]);
  }
  let p = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    p += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${p} Z`;
}

let uid = 0;

/** A colour block in Okio's wobbly shape, with an optional pattern inside. Children sit on top. */
export function BlobBlock({ color, pattern, light, seed = 1, style, children }: { color: string; pattern?: PatternKind; light?: boolean; seed?: number; style?: ViewStyle | ViewStyle[]; children?: ReactNode }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [id] = useState(() => `blob${++uid}`);
  const d = size.w ? blobPath(size.w, size.h, 28, 0, seed) : '';
  // Every colour block carries its role's pattern unless told otherwise.
  const kind = pattern ?? okio.rolePattern[color] ?? (color === colors.ink ? 'stars' : undefined);
  const isLight = light ?? color === colors.ink;
  return (
    <View style={style} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <ClipPath id={id}>
              <Path d={d} />
            </ClipPath>
          </Defs>
          <G clipPath={`url(#${id})`}>
            <Rect x={0} y={0} width={size.w} height={size.h} fill={color} />
            {kind ? (
              // Same scale as the first patterns: drawn on a 400×300 canvas and scaled to cover the block.
              <Svg width={size.w} height={size.h} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
                {patternShapes(kind, 400, 300, isLight)}
              </Svg>
            ) : null}
          </G>
        </Svg>
      ) : null}
      {children}
    </View>
  );
}
