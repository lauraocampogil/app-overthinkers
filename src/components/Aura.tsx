import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { night } from '@/theme';

import { Stars } from './scene';

/**
 * Okio's aura: the full-screen, slowly drifting gradient from Okio's voice screen, in Okio's cool
 * pastels: sky, periwinkle, mint and lavender clouds float and melt together, with a few stars; they swell with your voice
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

/** The night-sky palette (the same for everyone: Okio's signature look). */
export function auraPalette() {
  return { base: [...night.base] as [string, string, string], clouds: [...night.clouds] };
}

export function Aura({ level = 0, style, children }: { seed?: string; bloom?: number; level?: number; style?: ViewStyle | ViewStyle[]; children?: React.ReactNode }) {
  const { width: w, height: h } = useWindowDimensions();
  const pal = useMemo(() => auraPalette(), []);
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
        <BlurView intensity={55} tint="light" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.08)' }]} />
        {/* A few stars that slowly twinkle. */}
        <View style={{ position: 'absolute', top: 40, left: 0, right: 0, alignItems: 'center', opacity: 0.9 }}>
          <Stars n={12} width={w} height={h * 0.45} />
        </View>
      </View>
      {children}
    </View>
  );
}
