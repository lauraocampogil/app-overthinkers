import { useEffect } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors, fonts, fs, night, okio, radius } from '@/theme';

import { Mascot } from './Mascot';
import { patternShapes } from './pattern';

/**
 * Okio's room: one solid colour that follows the day (morning sky, afternoon lilac, evening violet),
 * with Okio's sparkle pattern. Not a gradient: calm, bold, the same language as the rest of the app.
 */
export function roomColor(hour = new Date().getHours()) {
  return hour < 12 ? okio.sky : hour < 18 ? okio.lilac : okio.violet;
}

export function Room({ color, style, children }: { color: string; style?: ViewStyle | ViewStyle[]; children?: React.ReactNode }) {
  return (
    <View style={[{ backgroundColor: color, overflow: 'hidden' }, style as ViewStyle]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} pointerEvents="none">
        {patternShapes('stars', 400, 300, false)}
      </Svg>
      {children}
    </View>
  );
}

/** What Okio says: one line, big, centred, appearing word by word as Okio speaks. No history. */
export function Subtitle({ text, sub }: { text: string; sub?: string }) {
  const words = text.split(' ');
  return (
    <View key={text} style={{ gap: 6, paddingHorizontal: 8 }}>
      <View style={styles.words}>
        {words.map((w, i) => (
          <Animated.Text key={`${i}${w}`} entering={FadeIn.delay(i * 70).duration(260)} style={styles.subtitle}>{w}{i < words.length - 1 ? ' ' : ''}</Animated.Text>
        ))}
      </View>
      {sub ? <Animated.Text entering={FadeIn.delay(words.length * 70 + 150).duration(400)} style={styles.subtitleSub}>{sub}</Animated.Text> : null}
    </View>
  );
}

/** Okio, breathing: it slowly grows and shrinks (in 4 s, out 6 s) when `breathing` is on. */
export function OkioBody({ seed, size, mood, color, bond, breathing, eat }: { seed: string; size: number; mood: 'calm' | 'happy' | 'tired'; color: number; bond: number; breathing?: boolean; eat?: number }) {
  const sc = useSharedValue(1);
  useEffect(() => {
    if (breathing) sc.value = withRepeat(withSequence(withTiming(1.22, { duration: 4000, easing: Easing.inOut(Easing.sin) }), withTiming(0.92, { duration: 6000, easing: Easing.inOut(Easing.sin) })), -1);
    else sc.value = withSpring(1);
  }, [breathing, sc]);
  // A little "gulp" each time Okio takes something into its pocket.
  useEffect(() => {
    if (eat) sc.value = withSequence(withTiming(1.12, { duration: 140 }), withSpring(1, { damping: 6 }));
  }, [eat, sc]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Animated.View style={st}>
      <Mascot seed={seed} size={size} mood={mood} color={color} bond={bond} />
    </Animated.View>
  );
}

/** A thought as a soft cloud that floats gently. */
export function Cloud({ text, i, active, onPress, fly }: { text: string; i: number; active?: boolean; onPress?: () => void; fly?: { x: number; y: number } | null }) {
  const y = useSharedValue(0);
  const f = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(i * 300, withRepeat(withTiming(1, { duration: 2400 + (i % 3) * 500, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [i, y]);
  // Flies to where it was sorted (Okio's pocket, Today or your goals), shrinking as it goes.
  useEffect(() => {
    if (fly) f.value = withTiming(1, { duration: 520, easing: Easing.in(Easing.cubic) });
  }, [fly, f]);
  const st = useAnimatedStyle(() => ({
    opacity: 1 - f.value * 0.9,
    transform: [{ translateX: (fly?.x ?? 0) * f.value }, { translateY: -6 * y.value + (fly?.y ?? 0) * f.value }, { scale: (active ? 1.06 : 1) * (1 - 0.75 * f.value) }],
  }));
  return (
    <Animated.View entering={ZoomIn.springify().damping(12)} style={[styles.cloud, active && styles.cloudActive, st]}>
      <Text style={[styles.cloudText, active && { fontSize: fs.body }]} numberOfLines={active ? 3 : 1} onPress={onPress}>{text}</Text>
    </Animated.View>
  );
}

/** "Didn't happen": a stamp that lands on a worry. */
export function Stamp({ label }: { label: string }) {
  return (
    <Animated.View entering={ZoomIn.springify().damping(9)} style={styles.stamp}>
      <Text style={styles.stampText}>{label}</Text>
    </Animated.View>
  );
}

/** The proof jar: one pebble per worry that didn't happen. It fills up over time. */
export function Jar({ n, size = 120, onNight }: { n: number; size?: number; onNight?: boolean }) {
  const line = onNight ? colors.white : colors.ink;
  const pebbles = Math.min(n, 30);
  const tones = [okio.pink, okio.sky, okio.violet, okio.lilac];
  return (
    <Svg width={size} height={size * 1.15} viewBox="0 0 100 115">
      <Rect x={30} y={4} width={40} height={10} rx={4} fill={line} />
      <Path d="M24 18 h52 a10 10 0 0 1 10 10 v66 a18 18 0 0 1 -18 18 h-36 a18 18 0 0 1 -18 -18 v-66 a10 10 0 0 1 10 -10z" fill={onNight ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.55)"} stroke={line} strokeWidth={3} />
      {Array.from({ length: pebbles }, (_, k) => {
        const row = Math.floor(k / 5);
        const col = k % 5;
        return <Circle key={k} cx={28 + col * 11 + (row % 2) * 5} cy={100 - row * 10} r={5} fill={tones[k % 4]} stroke={line} strokeWidth={1.2} />;
      })}
    </Svg>
  );
}

const starPath = (r: number) => `M${r} 0 C${r * 1.18} ${r * 0.82} ${r * 1.18} ${r * 0.82} ${r * 2} ${r} C${r * 1.18} ${r * 1.18} ${r * 1.18} ${r * 1.18} ${r} ${r * 2} C${r * 0.82} ${r * 1.18} ${r * 0.82} ${r * 1.18} 0 ${r} C${r * 0.82} ${r * 0.82} ${r * 0.82} ${r * 0.82} ${r} 0 Z`;

/** One star that slowly twinkles; a new one pops in. */
function Star({ x, y, r, k }: { x: number; y: number; r: number; k: number }) {
  const o = useSharedValue(1);
  useEffect(() => {
    o.value = withDelay((k * 377) % 2000, withRepeat(withSequence(withTiming(0.35, { duration: 1400 + (k % 4) * 300 }), withTiming(1, { duration: 1400 })), -1));
  }, [k, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View entering={ZoomIn.springify().damping(8)} style={[{ position: 'absolute', left: x - r, top: y - r }, st]}>
      <Svg width={r * 2} height={r * 2}><Path d={starPath(r)} fill={colors.white} /></Svg>
    </Animated.View>
  );
}

/** Okio's sky: a star for every good thing and every manifestation. */
export function Stars({ n, width = 300, height = 120 }: { n: number; width?: number; height?: number }) {
  const count = Math.min(n, 60);
  return (
    <View style={{ width, height }}>
      {Array.from({ length: count }, (_, k) => (
        <Star key={k} k={k} x={((k * 73) % 97) / 97 * (width - 24) + 12} y={((k * 41) % 89) / 89 * (height - 24) + 12} r={5 + (k % 3) * 3} />
      ))}
    </View>
  );
}

/** A pebble that leaves the worry and drops into the proof jar. */
export function FlyingPebble({ dx, dy, color }: { dx: number; dy: number; color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 800, easing: Easing.inOut(Easing.cubic) });
  }, [p]);
  const st = useAnimatedStyle(() => ({
    opacity: p.value < 0.92 ? 1 : (1 - p.value) * 12,
    transform: [{ translateX: dx * p.value }, { translateY: dy * p.value - Math.sin(p.value * Math.PI) * 80 }, { scale: 1 - 0.4 * p.value }],
  }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: color, borderWidth: 2, borderColor: colors.ink }, st]} />;
}

/** A slip of paper for tomorrow's list. */
export function Slip({ text, i }: { text: string; i: number }) {
  return (
    <Animated.View entering={FadeIn.duration(300)} style={[styles.slip, { transform: [{ rotate: `${((i % 3) - 1) * 2}deg` }] }]}>
      <Text style={styles.slipText} numberOfLines={1}>{text}</Text>
    </Animated.View>
  );
}

/** Where a thought can go: Okio's pocket, today's card, your goals. Drawn as simple filled shapes. */
export function DestIcon({ kind, size = 28 }: { kind: 'let' | 'act' | 'want'; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      {kind === 'let' ? <Path d="M6 9h20v8a10 10 0 0 1-20 0z" fill={colors.ink} /> : null}
      {kind === 'let' ? <Path d="M6 9h20" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" /> : null}
      {kind === 'act' ? <Rect x={6} y={6} width={20} height={22} rx={4} fill={colors.ink} /> : null}
      {kind === 'act' ? <Path d="M11 17l4 4 7-8" stroke={colors.white} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
      {kind === 'want' ? <Path d="M16 4c1 4 3 7 8 8-5 1-7 4-8 8-1-4-3-7-8-8 5-1 7-4 8-8z" fill={colors.ink} /> : null}
      {kind === 'want' ? <Circle cx={24} cy={24} r={3} fill={colors.ink} /> : null}
    </Svg>
  );
}

const styles = StyleSheet.create({
  words: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  subtitle: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 29, letterSpacing: -0.4, color: night.text, textAlign: 'center' },
  subtitleSub: { fontFamily: fonts.regular, fontSize: fs.small, lineHeight: 21, color: night.soft, textAlign: 'center' },
  cloud: { backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 10, maxWidth: 220, shadowColor: colors.ink, shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  cloudActive: { maxWidth: 300, paddingHorizontal: 22, paddingVertical: 16, borderRadius: radius.lg },
  cloudText: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.ink, textAlign: 'center' },
  stamp: { position: 'absolute', right: 12, top: 10, borderWidth: 3, borderColor: colors.ink, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: okio.pink, transform: [{ rotate: '-8deg' }] },
  stampText: { fontFamily: fonts.displayHeavy, fontSize: fs.caption, letterSpacing: 1.2, color: colors.ink },
  slip: { backgroundColor: colors.white, borderRadius: radius.xs, paddingHorizontal: 12, paddingVertical: 8, maxWidth: 160 },
  slipText: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.ink },
});
