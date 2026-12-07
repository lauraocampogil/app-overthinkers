import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useArc } from '@/store/arc';
import { colors, fonts, radius, shadow, type } from '@/theme';

import { BackIcon, CameraIcon, PlusIcon } from './icons';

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

/** "Today | Arcs | Squad" switch with the profile button, at the top of the main screens. */
export function TopBar({ active }: { active: 'today' | 'arcs' | 'squad' }) {
  const name = useArc((s) => s.name);
  const tabs = [
    { key: 'today' as const, label: 'Today', href: '/' as const },
    { key: 'arcs' as const, label: 'Arcs', href: '/arcs' as const },
    { key: 'squad' as const, label: 'Squad', href: '/squad' as const },
  ];
  return (
    <View style={styles.top}>
      <View style={styles.seg} accessibilityRole="tablist">
        {tabs.map((t) => {
          const on = t.key === active;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => {
                if (on) return;
                tap();
                router.replace(t.href);
              }}
              style={[styles.segTab, on && styles.segOn]}
              hitSlop={4}
            >
              <Text style={[styles.segText, on && { color: colors.white }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={() => router.push('/profile')} style={styles.me}>
        <Text style={styles.meText}>{(name.trim()[0] ?? 'Y').toUpperCase()}</Text>
      </Pressable>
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

/** Floating dock: join an arc (+) and today's proof (camera), the core action, biggest and in thumb reach. */
export function Dock({ onProof }: { onProof?: () => void }) {
  return (
    <View style={styles.dock} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Join an arc"
        onPress={() => {
          tap();
          router.replace('/arcs');
        }}
        style={({ pressed }) => [styles.dockBtn, styles.dockW, pressed && { transform: [{ scale: 0.96 }] }]}
      >
        <PlusIcon />
      </Pressable>
      {onProof ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add today's proof"
          onPress={() => {
            thump();
            onProof();
          }}
          style={({ pressed }) => [styles.dockBtn, styles.dockK, pressed && { transform: [{ scale: 0.96 }] }]}
        >
          <CameraIcon />
        </Pressable>
      ) : null}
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
  seg: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 22, backgroundColor: colors.card },
  segTab: { minHeight: 36, paddingHorizontal: 15, borderRadius: 18, justifyContent: 'center' },
  segOn: { backgroundColor: colors.ink },
  segText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  me: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  meText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 28, flexDirection: 'row', gap: 14, justifyContent: 'center' },
  dockBtn: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', ...shadow },
  dockW: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  dockK: { backgroundColor: colors.ink },
});

export const ui = { radius };
