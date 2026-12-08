import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, fs, okio, radius, type } from '@/theme';

import { useBloom } from '@/lib/mascot';

import { BackIcon } from './icons';
import { greyed } from './Mascot';

export const tap = () => void Haptics.selectionAsync().catch(() => {});
export const thump = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
export const success = () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

/** The calm Okio aurora behind a screen: blue to lilac at the top, fading into white. */
export function Ambient({ height = 420 }: { height?: number }) {
  const b = useBloom();
  const c = okio.aurora.map((x) => greyed(x, (1 - b) * 0.8)) as [string, string, string];
  return <LinearGradient pointerEvents="none" colors={c} locations={[0, 0.45, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height }} />;
}

export function Screen({ children, style, edges = ['top'] }: { children: ReactNode; style?: ViewStyle; edges?: ('top' | 'bottom')[] }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Ambient />
      <SafeAreaView style={[{ flex: 1 }, style]} edges={edges}>
        {children}
      </SafeAreaView>
    </View>
  );
}

export function PrimaryButton({ label, onPress, variant = 'dark', disabled }: { label: string; onPress: () => void; variant?: 'dark' | 'ghost' | 'light'; disabled?: boolean }) {
  const bg = variant === 'dark' ? colors.ink : variant === 'light' ? colors.white : colors.card;
  const fg = variant === 'dark' ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export const Label = ({ children, style }: { children: ReactNode; style?: object }) => <Text style={[type.label, style]}>{children}</Text>;

export function SectionHead({ title, right }: { title: string; right?: string }) {
  return (
    <View style={styles.sh}>
      <Label>{title}</Label>
      {right ? <Text style={styles.shRight}>{right}</Text> : null}
    </View>
  );
}

export function Pill({ children, onPress, dark }: { children: ReactNode; onPress?: () => void; dark?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[styles.pill, dark && { backgroundColor: colors.ink }]}>
      {children}
    </Pressable>
  );
}

export function Avatar({ name, size = 40, on = true }: { name: string; size?: number; on?: boolean }) {
  return (
    <View style={[styles.av, { width: size, height: size, borderRadius: size / 2, backgroundColor: on ? colors.ink : colors.cardDeep }]}>
      <Text style={[styles.avText, { color: on ? colors.white : colors.ink, fontSize: size * 0.38 }]}>{(name.trim()[0] ?? '?').toUpperCase()}</Text>
    </View>
  );
}

export function BackBar({ title }: { title?: string }) {
  return (
    <View style={[styles.top, { justifyContent: 'flex-start', gap: 12 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.me}>
        <BackIcon />
      </Pressable>
      {title ? <Text style={type.h2}>{title}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { height: 58, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  btnText: { fontFamily: fonts.semibold, fontSize: fs.body },
  sh: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 4, marginBottom: 12 },
  shRight: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.card },
  av: { alignItems: 'center', justifyContent: 'center' },
  avText: { fontFamily: fonts.semibold },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, minHeight: 56 },
  me: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});

export const ui = { radius };

/** Selectable chip (single or multi select). */
export function Chip({ label, on, onPress, badge }: { label: string; on: boolean; onPress: () => void; badge?: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [chip.base, on && chip.on, pressed && { transform: [{ scale: 0.97 }] }]}
    >
      <Text style={[chip.text, on && { color: colors.white }]}>{label}</Text>
      {badge ? <Text style={[chip.badge, on && { color: colors.white, borderColor: colors.white }]}>{badge}</Text> : null}
    </Pressable>
  );
}

const chip = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.card },
  on: { backgroundColor: colors.ink },
  text: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  badge: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 0.4, color: colors.muted, borderWidth: 1, borderColor: colors.faint, borderRadius: radius.xs, paddingHorizontal: 4, overflow: 'hidden' },
});

/** Big, soft text field used for journaling. */
export const fieldStyle = {
  minHeight: 56,
  borderRadius: radius.md,
  backgroundColor: colors.card,
  paddingHorizontal: 16,
  paddingVertical: 16,
  fontFamily: fonts.regular,
  fontSize: fs.body,
  lineHeight: 24,
  color: colors.ink,
} as const;
