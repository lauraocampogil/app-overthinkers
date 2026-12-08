import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, runOnJS, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { colors, fonts, fs, okio, onGradient, radius } from '@/theme';

import { useT } from '@/i18n';

import { OkioGradient } from './goal';
import { success, tap, thump } from './ui';

const IN = 2000;
const OUT = 2000;

/**
 * One repetition = one breath (in 2s, out 2s). The function matches the goal: an affirmation said
 * slowly, felt, not tapped through 55 times in ten seconds.
 */
export function BreathButton({ count, need, disabled, onBreath }: { count: number; need: number; disabled?: boolean; onBreath: () => void }) {
  const t = useT();
  const scale = useSharedValue(0.82);
  const [phase, setPhase] = useState<'idle' | 'in' | 'out'>('idle');
  const done = count >= need;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const breathe = () => {
    if (phase !== 'idle' || done || disabled) return;
    tap();
    setPhase('in');
    scale.value = withSequence(
      withTiming(1, { duration: IN, easing: Easing.inOut(Easing.sin) }),
      withTiming(0.82, { duration: OUT, easing: Easing.inOut(Easing.sin) }),
    );
    timers.current.push(setTimeout(() => setPhase('out'), IN));
    timers.current.push(
      setTimeout(() => {
        setPhase('idle');
        if (count + 1 >= need) success();
        else thump();
        onBreath();
      }, IN + OUT),
    );
  };
  const st = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const label = done ? t('common.done') : phase === 'in' ? t('breath.in') : phase === 'out' ? t('breath.out') : t('breath.tap');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${t('breath.count', { n: count, need })}`} onPress={breathe} disabled={disabled || done} style={{ alignSelf: 'center', alignItems: 'center', gap: 12, opacity: disabled ? 0.4 : 1 }}>
      <Animated.View style={[styles.breath, st]}>
        <OkioGradient style={StyleSheet.absoluteFill as never} />
        <Text style={styles.breathNum}>{count}</Text>
        <Text style={styles.breathOf}>/ {need}</Text>
      </Animated.View>
      <Text style={styles.breathLabel}>{label}</Text>
    </Pressable>
  );
}

/**
 * Press and hold to seal: a small ceremony that makes "sending it to the future" feel deliberate,
 * and can't happen by accident. Releasing early simply resets.
 */
export function HoldButton({ label, onDone, disabled, ms = 1200 }: { label: string; onDone: () => void; disabled?: boolean; ms?: number }) {
  const p = useSharedValue(0);
  const [w, setW] = useState(0);
  const start = () => {
    if (disabled) return;
    tap();
    p.value = withTiming(1, { duration: ms, easing: Easing.linear }, (fin) => {
      if (fin) runOnJS(finish)();
    });
  };
  const finish = () => {
    success();
    onDone();
    p.value = 0;
  };
  const stop = () => {
    cancelAnimation(p);
    p.value = withTiming(0, { duration: 250 });
  };
  const fill = useAnimatedStyle(() => ({ width: p.value * w }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint="Press and hold" onPressIn={start} onPressOut={stop} disabled={disabled} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[styles.hold, disabled && { opacity: 0.4 }]}>
      <Animated.View style={[styles.holdFill, fill]}>
        <OkioGradient full style={StyleSheet.absoluteFill as never} />
      </Animated.View>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Text style={styles.holdText}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  breath: { width: 176, height: 176, borderRadius: radius.pill, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  breathNum: { fontFamily: fonts.num, fontSize: fs.number, letterSpacing: -1.6, color: colors.ink },
  breathOf: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.ink },
  breathLabel: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  hold: { height: 56, borderRadius: radius.pill, backgroundColor: colors.ink, overflow: 'hidden', justifyContent: 'center' },
  holdFill: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  holdText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.white, textAlign: 'center', lineHeight: 56 },
});
