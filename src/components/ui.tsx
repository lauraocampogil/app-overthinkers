import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts, radius, type } from '@/theme';

import { BackIcon } from './icons';

export const tap = () => void Haptics.selectionAsync().catch(() => {});
export const thump = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
export const success = () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

export function Screen({ children, style, edges = ['top'] }: { children: ReactNode; style?: ViewStyle; edges?: ('top' | 'bottom')[] }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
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
  btn: { height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  btnText: { fontFamily: fonts.semibold, fontSize: 17 },
  sh: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 4, marginBottom: 10 },
  shRight: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: colors.card },
  av: { alignItems: 'center', justifyContent: 'center' },
  avText: { fontFamily: fonts.semibold },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, minHeight: 56 },
  me: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});

export const ui = { radius };
