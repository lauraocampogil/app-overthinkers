import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { colors, fonts, fs, radius } from '@/theme';

import { CheckIcon } from './icons';
import { tap } from './ui';

const ACircle = Animated.createAnimatedComponent(Circle);

/** Progress ring for today; the stroke eases to its new length each time a step is done. */
export function Ring({ progress, label, size = 76, stroke = 7 }: { progress: number; label: string; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(progress);
  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(1, progress)), { duration: 500 });
  }, [progress, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.line} strokeWidth={stroke} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke={colors.ink} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${c} ${c}`} animatedProps={props} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[styles.ringText, { fontSize: size / 3.6 }]}>{label}</Text>
      </View>
    </View>
  );
}

/** The arc board: one cell per day; done days fill in black, today is outlined and pops when locked. */
export function Board({ total, doneIdx, todayIdx, todayDone, fill = colors.ink }: { total: number; doneIdx: Set<number>; todayIdx: number; todayDone: boolean; fill?: string }) {
  const cols = total <= 7 ? 7 : total <= 31 ? 10 : 15;
  const pop = useSharedValue(1);
  useEffect(() => {
    if (todayDone) pop.value = withSequence(withTiming(0.4, { duration: 1 }), withSpring(1, { damping: 7, stiffness: 180 }));
  }, [todayDone, pop]);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const gap = cols === 15 ? 4 : 6;
  return (
    <View style={[styles.grid, { gap }]}>
      {Array.from({ length: total }, (_, i) => {
        const isToday = i === todayIdx;
        const filled = doneIdx.has(i) || (isToday && todayDone);
        const cell = (
          <View
            style={[
              styles.cell,
              filled && { backgroundColor: fill },
              isToday && !filled && [styles.cellToday, { borderColor: fill }],
            ]}
          />
        );
        return (
          <View key={i} style={{ width: `${100 / cols}%`, paddingHorizontal: gap / 2, paddingBottom: gap }}>
            {isToday ? <Animated.View style={popStyle}>{cell}</Animated.View> : cell}
          </View>
        );
      })}
    </View>
  );
}

export function RuleRow({ title, detail, on, next, onPress }: { title: string; detail?: string; on: boolean; next?: boolean; onPress?: () => void }) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      disabled={!onPress}
      onPress={() => {
        tap();
        s.value = withSequence(withTiming(0.8, { duration: 80 }), withSpring(1, { damping: 8 }));
        onPress?.();
      }}
      style={styles.row}
    >
      <Animated.View style={[styles.box, on && styles.boxOn, st]}>{on ? <CheckIcon size={14} /> : null}</Animated.View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, on && styles.rowDone]}>{title}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {next && !on ? (
        <View style={styles.next}>
          <Text style={styles.nextText}>Next</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function MissionCard({ text, done, onPress }: { text: string; done: boolean; onPress: () => void }) {
  return (
    <View style={styles.mission}>
      <View style={{ flex: 1 }}>
        <Text style={styles.missionK}>Mission of the day</Text>
        <Text style={styles.missionText}>{text}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          tap();
          onPress();
        }}
        style={[styles.missionBtn, done && styles.missionBtnDone]}
      >
        <Text style={[styles.missionBtnText, done && { color: colors.white }]}>{done ? 'Done' : 'Mark done'}</Text>
      </Pressable>
    </View>
  );
}

export function Level({ value }: { value: 1 | 2 | 3 }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2, 3].map((i) => (
        <View key={i} style={{ width: 14, height: 4, borderRadius: radius.pill, backgroundColor: i <= value ? colors.ink : colors.line }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  ringText: { fontFamily: fonts.num, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 },
  cell: { width: '100%', aspectRatio: 1, borderRadius: 4, backgroundColor: colors.cardDeep },
  cellToday: { backgroundColor: colors.white, borderWidth: 2, borderColor: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 8 },
  box: { width: 22, height: 22, borderRadius: radius.xs, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  rowTitle: { fontFamily: fonts.medium, fontSize: fs.body, color: colors.ink },
  rowDone: { color: colors.muted, textDecorationLine: 'line-through' },
  rowDetail: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted, marginTop: 2 },
  next: { backgroundColor: colors.ink, borderRadius: radius.xs, paddingHorizontal: 8, paddingVertical: 4 },
  nextText: { fontFamily: fonts.semibold, fontSize: fs.label, color: colors.white },
  mission: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: radius.lg, backgroundColor: colors.ink },
  missionK: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.faint },
  missionText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 22, color: colors.white, marginTop: 2 },
  missionBtn: { height: 44, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.white, justifyContent: 'center' },
  missionBtnDone: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.muted },
  missionBtnText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
});

/** Rank emblem: one more arc lights up at every rank (Finch's bird growing up, drawn as arcs). */
export function RankEmblem({ index, size = 56, color = colors.ink }: { index: number; size?: number; color?: string }) {
  const rings = 7;
  return (
    <Svg width={size} height={size} viewBox="0 0 56 56">
      {Array.from({ length: rings }, (_, i) => {
        const r = 6 + i * 3.4;
        const on = i <= index;
        return <Circle key={i} cx={28} cy={28} r={r} fill="none" stroke={on ? color : colors.line} strokeWidth={2} strokeDasharray={`${Math.PI * r} ${Math.PI * r}`} strokeLinecap="round" transform="rotate(180 28 28)" />;
      })}
      <Circle cx={28} cy={28} r={2.6} fill={index >= 5 ? colors.fire : color} />
    </Svg>
  );
}
