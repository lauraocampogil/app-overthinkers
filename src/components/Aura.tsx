import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { greyed, mascotTraits } from './Mascot';

/**
 * Okio's aura: the full-screen, slowly drifting gradient from Okio's voice screen. Soft colour clouds
 * in this person's Okio colours float and melt together under frosted glass; they swell with your voice
 * (`level`, 0..1) and with Okio's breathing.
 */
const BLOBS = [
  { x: 0.1, y: 0.1, r: 0.95, dx: 0.18, dy: 0.12, ms: 9000 },
  { x: 0.85, y: 0.05, r: 0.8, dx: -0.15, dy: 0.18, ms: 11000 },
  { x: 0.9, y: 0.6, r: 1.0, dx: -0.2, dy: -0.12, ms: 10000 },
  { x: 0.15, y: 0.75, r: 0.9, dx: 0.16, dy: -0.15, ms: 12000 },
  { x: 0.5, y: 1.05, r: 0.85, dx: 0.1, dy: -0.1, ms: 13000 },
];

function Blob({ color, x, y, r, dx, dy, ms, i, w, h, level }: (typeof BLOBS)[number] & { color: string; i: number; w: number; h: number; level: SharedValue<number> }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(i * 300, withRepeat(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [i, ms, p]);
  const size = r * w * 1.6;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x * w - size / 2 + dx * w * p.value }, { translateY: y * h - size / 2 + dy * h * p.value }, { scale: 1 + level.value * 0.3 }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={`aura${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity="0.95" />
            <Stop offset="0.35" stopColor={color} stopOpacity="0.65" />
            <Stop offset="0.7" stopColor={color} stopOpacity="0.2" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#aura${i})`} />
      </Svg>
    </Animated.View>
  );
}

/** Okio's colours for the aura; `bloom` 0..1 goes from soft grey to its full colours. */
export function auraPalette(seed: string, bloom: number) {
  const p = mascotTraits(seed).palette;
  const c = (hex: string) => greyed(hex, 1 - Math.max(0.55, bloom));
  return { base: [c(p.a), c(p.mid), c(p.core)] as [string, string, string], clouds: [p.a, p.b, p.mid, p.edge, p.core].map(c) };
}

export function Aura({ seed, bloom = 1, level = 0, style, children }: { seed: string; bloom?: number; level?: number; style?: ViewStyle | ViewStyle[]; children?: React.ReactNode }) {
  const { width: w, height: h } = useWindowDimensions();
  const pal = useMemo(() => auraPalette(seed, bloom), [seed, bloom]);
  const lv = useSharedValue(0);
  useEffect(() => {
    lv.value = withTiming(level, { duration: 200 });
  }, [level, lv]);
  return (
    <View style={[{ overflow: 'hidden' }, style as ViewStyle]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <LinearGradient colors={pal.base} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        {BLOBS.map((b, i) => <Blob key={i} {...b} color={pal.clouds[i]} i={i} w={w} h={h} level={lv} />)}
        {/* Frosted glass melts the clouds together and keeps text readable. */}
        <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.10)' }]} />
      </View>
      {children}
    </View>
  );
}
