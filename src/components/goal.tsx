import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { areaLabel, suggestAffirmations, suggestMantras, type AreaId, type Goal } from '@/data/manifest';
import { colors, fonts, fs, okio, onGradient, radius, type } from '@/theme';

import { useBloom } from '@/lib/mascot';

import { CheckIcon } from './icons';
import { greyed } from './Mascot';
import { fieldStyle, tap } from './ui';

/**
 * Okio's gradient, for heroes and the mantra card. It blooms with the person's progress (see
 * useBloom): softer on day 1, full colour on day 30. `full` skips that (paywall, onboarding reveal).
 */
export function OkioGradient({ children, style, soft, full }: { children?: React.ReactNode; style?: ViewStyle | ViewStyle[]; soft?: boolean; full?: boolean }) {
  const b = useBloom();
  const base = soft ? okio.soft : okio.hero;
  const c = full ? [...base] : base.map((x) => greyed(x, (1 - b) * 0.8));
  return (
    <LinearGradient colors={c as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
      {children}
    </LinearGradient>
  );
}

/**
 * A soft halo of Okio's colours behind the mascot: light, not a box. It blooms with progress.
 * Use this instead of putting the mascot on a gradient card.
 */
export function Glow({ size, children, full }: { size: number; children?: React.ReactNode; full?: boolean }) {
  const b = full ? 1 : useBloom(); // eslint-disable-line react-hooks/rules-of-hooks
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="okioGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={okio.lilac} stopOpacity={0.15 + 0.5 * b} />
            <Stop offset="0.5" stopColor={okio.sky} stopOpacity={0.3 * b} />
            <Stop offset="1" stopColor={colors.white} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#okioGlow)" />
      </Svg>
      {children}
    </View>
  );
}

/** A big tappable row with a round check: for single or multi choice. */
export function OptionRow({ label, sub, on, onPress, right }: { label: string; sub?: string; on: boolean; onPress: () => void; right?: React.ReactNode }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.rowText, on && { color: colors.white }]}>{label}</Text>
        {sub ? <Text style={[type.muted, { fontSize: fs.caption }, on && { color: onGradient.soft }]}>{sub}</Text> : null}
      </View>
      {right ?? <View style={[styles.check, on && styles.checkOn]}>{on ? <CheckIcon size={13} color={colors.ink} /> : null}</View>}
    </Pressable>
  );
}

/**
 * Pick an affirmation (Hick's law: three options, one tap). Believable by default because they don't
 * backfire on hard days; "Bolder" swaps the three. Your own words sit behind one link.
 */
export function AffirmationPicker({ area, bold, setBold, picked, setPicked, max = 1 }: { area: AreaId; bold: boolean; setBold: (b: boolean) => void; picked: string[]; setPicked: (p: string[]) => void; max?: number }) {
  const [writing, setWriting] = useState(false);
  const [own, setOwn] = useState('');
  const options = suggestAffirmations(area, bold);
  const extra = picked.filter((p) => !options.includes(p));
  const toggle = (a: string) => setPicked(max === 1 ? [a] : picked.includes(a) ? picked.filter((x) => x !== a) : picked.length < max ? [...picked, a] : [...picked.slice(1), a]);
  const addOwn = () => {
    if (!own.trim()) return;
    toggle(own.trim());
    setOwn('');
    setWriting(false);
  };
  return (
    <View style={{ gap: 8 }}>
      {[...extra, ...options].map((a) => (
        <OptionRow key={a} label={a} on={picked.includes(a)} onPress={() => toggle(a)} />
      ))}
      {writing ? (
        <TextInput value={own} onChangeText={setOwn} autoFocus placeholder="Your own words" placeholderTextColor={colors.faint} style={fieldStyle} onSubmitEditing={addOwn} onBlur={addOwn} returnKeyType="done" />
      ) : (
        <View style={styles.links}>
          <Pressable onPress={() => { tap(); setBold(!bold); }} hitSlop={8}><Text style={styles.textLink}>{bold ? 'Gentler ones' : 'Bolder ones'}</Text></Pressable>
          <Pressable onPress={() => { tap(); setWriting(true); }} hitSlop={8}><Text style={styles.textLink}>Write my own</Text></Pressable>
        </View>
      )}
    </View>
  );
}

/** Pick a mantra: three options, or your own behind one link. */
export function MantraPicker({ area, value, onChange }: { area?: AreaId; value: string; onChange: (m: string) => void }) {
  const options = suggestMantras(area);
  const custom = !!value && !options.includes(value);
  const [writing, setWriting] = useState(custom);
  return (
    <View style={{ gap: 8 }}>
      {options.map((m) => (
        <OptionRow key={m} label={m} on={value === m} onPress={() => { setWriting(false); onChange(m); }} />
      ))}
      {writing ? (
        <TextInput value={custom ? value : ''} onChangeText={onChange} autoFocus placeholder="2 to 5 words" placeholderTextColor={colors.faint} maxLength={40} style={[fieldStyle, { borderWidth: 1.5, borderColor: colors.ink }]} />
      ) : (
        <View style={styles.links}>
          <Pressable onPress={() => { tap(); setWriting(true); }} hitSlop={8}><Text style={styles.textLink}>Write my own</Text></Pressable>
        </View>
      )}
    </View>
  );
}

/** A goal at a glance: area, your words, the first affirmation and how many days you worked on it. */
export function GoalCard({ goal, days, onPress, compact, style }: { goal: Goal; days: number; onPress?: () => void; compact?: boolean; style?: ViewStyle }) {
  const done = !!goal.achievedAt;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.goal, compact && styles.goalCompact, style, pressed && { opacity: 0.85 }]}>
      <View style={styles.goalTop}>
        <Text style={styles.area}>{areaLabel(goal.area)}</Text>
        {done ? <Text style={styles.achieved}>Achieved</Text> : <Text style={styles.days}>{days} {days === 1 ? 'day' : 'days'}</Text>}
      </View>
      <Text style={[styles.goalText, compact && { fontSize: fs.body, lineHeight: 22 }]} numberOfLines={compact ? 3 : 4}>{goal.text}</Text>
      {goal.affirmations[0] ? <Text style={styles.goalAff} numberOfLines={2}>“{goal.affirmations[0]}”</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 16, borderRadius: radius.md, backgroundColor: colors.card },
  rowOn: { backgroundColor: colors.ink },
  rowText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 21, color: colors.ink },
  check: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.white, borderColor: colors.white },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 24, paddingTop: 8 },
  textLink: { fontFamily: fonts.semibold, fontSize: fs.small, color: okio.blue },
  seg: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.md, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.white, shadowColor: okio.deep, shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.muted },
  add: { height: 56, paddingHorizontal: 20, borderRadius: radius.md, backgroundColor: colors.ink, justifyContent: 'center' },
  addText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.white },
  goal: { borderRadius: radius.lg, padding: 16, gap: 8, overflow: 'hidden', minHeight: 132, backgroundColor: colors.card },
  goalCompact: { width: 232, minHeight: 156 },
  goalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  area: { fontFamily: fonts.semibold, fontSize: fs.caption, letterSpacing: 0.3, color: okio.deep, textTransform: 'uppercase' },
  days: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.muted },
  achieved: { fontFamily: fonts.semibold, fontSize: fs.label, color: colors.white, backgroundColor: okio.blue, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.xs, overflow: 'hidden' },
  goalText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 24, letterSpacing: -0.4, color: colors.ink },
  goalAff: { fontFamily: fonts.regular, fontSize: fs.small, lineHeight: 19, color: okio.deep },
});
