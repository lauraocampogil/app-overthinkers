import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import type { Verify } from '@/data/arcs';
import type { Accent } from '@/lib/accent';
import type { Measure } from '@/lib/measure';
import { colors, fonts } from '@/theme';

import { BookIcon, CameraIcon, CheckIcon, ChevronIcon, ClockIcon, DropIcon, DumbbellIcon, ForkIcon, HandIcon, StepsIcon, SunriseIcon } from './icons';
import { tap } from './ui';

export function KindIcon({ kind, color = colors.ink, size = 20 }: { kind: Verify['kind']; color?: string; size?: number }) {
  switch (kind) {
    case 'steps': return <StepsIcon color={color} size={size} />;
    case 'workout': return <DumbbellIcon color={color} size={size} />;
    case 'water': return <DropIcon color={color} size={size} />;
    case 'read': return <BookIcon color={color} size={size} />;
    case 'meal': return <ForkIcon color={color} size={size} />;
    case 'timer': return <ClockIcon color={color} size={size} />;
    case 'wake': return <SunriseIcon color={color} size={size} />;
    case 'photo': return <CameraIcon color={color} size={size} />;
    case 'honour': return <HandIcon color={color} size={size} />;
  }
}

/** How each kind is measured, in a few words (shown under the title when nothing is logged yet). */
export const HOW: Record<Verify['kind'], string> = {
  steps: 'From Health',
  workout: 'From Health',
  water: 'Health or tap per glass',
  read: 'Photo + summary, checked by Okio',
  meal: 'Photo of each meal, checked by Okio',
  timer: 'Focus timer',
  wake: 'Camera photo, time-stamped',
  photo: 'Camera photo',
  honour: 'Your word',
};

/** One rule on Today: icon, title, what's measured so far, a thin progress line, and a tick when done. */
export function MeasuredRow({ title, kind, m, accent, onPress, last }: { title: string; kind: Verify['kind']; m: Measure; accent: Accent; onPress: () => void; last?: boolean }) {
  const bar = useAnimatedStyle(() => ({ width: withTiming(`${Math.round(m.progress * 100)}%`, { duration: 450 }) }), [m.progress]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${m.label}${m.done ? '. Done' : ''}`}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.row, !last && styles.sep, pressed && { opacity: 0.6 }]}
    >
      <View style={[styles.icon, { backgroundColor: m.done ? accent.soft : colors.card }]}>
        <KindIcon kind={kind} color={m.done ? accent.deep : colors.ink} />
      </View>
      <View style={styles.mid}>
        <Text style={[styles.title, m.done && styles.titleDone]} numberOfLines={1}>{title}</Text>
        <Text style={styles.sub} numberOfLines={1}>{m.label}</Text>
        {!m.done && m.progress > 0 ? (
          <View style={styles.track}>
            <Animated.View style={[styles.fill, { backgroundColor: accent.accent }, bar]} />
          </View>
        ) : null}
      </View>
      {m.done ? (
        <View style={[styles.tick, { backgroundColor: accent.accent }]}><CheckIcon size={14} /></View>
      ) : (
        <ChevronIcon />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, minHeight: 64 },
  sep: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  mid: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, color: colors.ink, letterSpacing: -0.2 },
  titleDone: { color: colors.muted },
  sub: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 16, color: colors.muted },
  track: { height: 4, borderRadius: 2, backgroundColor: colors.cardDeep, marginTop: 6, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
