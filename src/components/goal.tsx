import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';

import { areaLabel, suggestAffirmations, suggestMantras, type AreaId, type Goal } from '@/data/manifest';
import { colors, fonts, okio, type } from '@/theme';

import { CheckIcon } from './icons';
import { fieldStyle, tap } from './ui';

/** Okio's gradient, for heroes and the mantra card. */
export function OkioGradient({ children, style, soft }: { children?: React.ReactNode; style?: ViewStyle | ViewStyle[]; soft?: boolean }) {
  return (
    <LinearGradient colors={soft ? [...okio.soft] : [...okio.hero]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
      {children}
    </LinearGradient>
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
        {sub ? <Text style={[type.muted, { fontSize: 13 }, on && { color: '#C9C9CF' }]}>{sub}</Text> : null}
      </View>
      {right ?? <View style={[styles.check, on && styles.checkOn]}>{on ? <CheckIcon size={13} color={colors.ink} /> : null}</View>}
    </Pressable>
  );
}

/**
 * Pick up to `max` affirmations for a goal. Believable ones first (they don't backfire on hard days);
 * "Bold" switches the list. Your own words always win.
 */
export function AffirmationPicker({ area, bold, setBold, picked, setPicked, max = 2 }: { area: AreaId; bold: boolean; setBold: (b: boolean) => void; picked: string[]; setPicked: (p: string[]) => void; max?: number }) {
  const [own, setOwn] = useState('');
  const list = [...new Set([...picked.filter((p) => !suggestAffirmations(area, bold).includes(p)), ...suggestAffirmations(area, bold)])];
  const toggle = (a: string) => setPicked(picked.includes(a) ? picked.filter((x) => x !== a) : picked.length < max ? [...picked, a] : [...picked.slice(1), a]);
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.seg}>
        {[false, true].map((b) => (
          <Pressable key={String(b)} accessibilityRole="tab" accessibilityState={{ selected: bold === b }} onPress={() => { tap(); setBold(b); }} style={[styles.segBtn, bold === b && styles.segOn]}>
            <Text style={[styles.segText, bold === b && { color: colors.ink }]}>{b ? 'Bold' : 'Believable'}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[type.muted, { fontSize: 13 }]}>{bold ? '"I am…" Big energy. Great on good days.' : '"I\'m becoming…" Feels true even on hard days, so it keeps working.'}</Text>
      {list.map((a) => (
        <OptionRow key={a} label={a} on={picked.includes(a)} onPress={() => toggle(a)} />
      ))}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput value={own} onChangeText={setOwn} placeholder="Or write your own" placeholderTextColor={colors.faint} style={[fieldStyle, { flex: 1 }]} onSubmitEditing={() => { if (own.trim()) { toggle(own.trim()); setOwn(''); } }} returnKeyType="done" />
        <Pressable accessibilityRole="button" accessibilityLabel="Add" disabled={!own.trim()} onPress={() => { tap(); toggle(own.trim()); setOwn(''); }} style={[styles.add, { opacity: own.trim() ? 1 : 0.3 }]}>
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Pick or write one mantra: 2–5 words you can read in a second. */
export function MantraPicker({ area, value, onChange }: { area?: AreaId; value: string; onChange: (m: string) => void }) {
  const options = suggestMantras(area);
  const custom = value && !options.includes(value);
  return (
    <View style={{ gap: 8 }}>
      {options.map((m) => (
        <OptionRow key={m} label={m} on={value === m} onPress={() => onChange(m)} />
      ))}
      <TextInput
        value={custom ? value : ''}
        onChangeText={onChange}
        placeholder="Or write your own (2 to 5 words)"
        placeholderTextColor={colors.faint}
        maxLength={40}
        style={[fieldStyle, custom ? { borderWidth: 1.5, borderColor: colors.ink } : null]}
      />
    </View>
  );
}

/** A goal at a glance: area, your words, the first affirmation and how many days you worked on it. */
export function GoalCard({ goal, days, onPress, compact, style }: { goal: Goal; days: number; onPress?: () => void; compact?: boolean; style?: ViewStyle }) {
  const done = !!goal.achievedAt;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.goal, compact && styles.goalCompact, style, pressed && { opacity: 0.85 }]}>
      <OkioGradient soft style={StyleSheet.absoluteFill as ViewStyle} />
      <View style={styles.goalTop}>
        <Text style={styles.area}>{areaLabel(goal.area)}</Text>
        {done ? <Text style={styles.achieved}>Achieved</Text> : <Text style={styles.days}>{days} {days === 1 ? 'day' : 'days'}</Text>}
      </View>
      <Text style={[styles.goalText, compact && { fontSize: 17, lineHeight: 22 }]} numberOfLines={compact ? 3 : 4}>{goal.text}</Text>
      {goal.affirmations[0] ? <Text style={styles.goalAff} numberOfLines={2}>“{goal.affirmations[0]}”</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 20, backgroundColor: colors.card },
  rowOn: { backgroundColor: colors.ink },
  rowText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, color: colors.ink },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.white, borderColor: colors.white },
  seg: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 22, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.white, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.muted },
  add: { height: 56, paddingHorizontal: 20, borderRadius: 20, backgroundColor: colors.ink, justifyContent: 'center' },
  addText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  goal: { borderRadius: 24, padding: 16, gap: 8, overflow: 'hidden', minHeight: 132 },
  goalCompact: { width: 232, minHeight: 156 },
  goalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  area: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.3, color: okio.deep, textTransform: 'uppercase' },
  days: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  achieved: { fontFamily: fonts.semibold, fontSize: 11, color: colors.white, backgroundColor: okio.blue, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  goalText: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 24, letterSpacing: -0.4, color: colors.ink },
  goalAff: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: okio.deep },
});
