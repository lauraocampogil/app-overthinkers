import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type ViewStyle } from 'react-native';

import { useT } from '@/i18n';
import { starCount } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { areaLabel, suggestAffirmations, suggestMantras, type AreaId, type Goal } from '@/data/manifest';
import { colors, fonts, fs, okio, onGradient, radius, type } from '@/theme';

import { CheckIcon } from './icons';
import { BlobBlock } from './blob';
import { fieldStyle, tap } from './ui';

/**
 * Okio's gradient, for heroes and the mantra card. It blooms with the person's progress (see
 * useBloom): softer on day 1, full colour on day 30. `full` skips that (paywall, onboarding reveal).
 */
export function OkioGradient({ children, style, soft }: { children?: React.ReactNode; style?: ViewStyle | ViewStyle[]; soft?: boolean; full?: boolean }) {
  // Solid Okio violet (soft = mist). Pale gradients made the app look generic.
  return <View style={[{ backgroundColor: soft ? okio.mist : okio.violet }, style as ViewStyle]}>{children}</View>;
}

/**
 * A soft halo of Okio's colours behind the mascot: light, not a box. It blooms with progress.
 * Use this instead of putting the mascot on a gradient card.
 */
export function Glow({ size, children }: { size: number; children?: React.ReactNode; full?: boolean; color?: string }) {
  // Nothing behind Okio: it stands on its own.
  return <View style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'center' }}>{children}</View>;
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
  const t = useT();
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
        <TextInput value={own} onChangeText={setOwn} autoFocus placeholder={t('affirm.ownPh')} placeholderTextColor={colors.faint} style={fieldStyle} onSubmitEditing={addOwn} onBlur={addOwn} returnKeyType="done" />
      ) : (
        <View style={styles.links}>
          <Pressable onPress={() => { tap(); setBold(!bold); }} hitSlop={8}><Text style={styles.textLink}>{bold ? t('affirm.gentler') : t('affirm.bolder')}</Text></Pressable>
          <Pressable onPress={() => { tap(); setWriting(true); }} hitSlop={8}><Text style={styles.textLink}>{t('affirm.own')}</Text></Pressable>
        </View>
      )}
    </View>
  );
}

/** Pick a mantra: three options, or your own behind one link. */
export function MantraPicker({ area, value, onChange }: { area?: AreaId; value: string; onChange: (m: string) => void }) {
  const t = useT();
  const options = suggestMantras(area);
  const custom = !!value && !options.includes(value);
  const [writing, setWriting] = useState(custom);
  return (
    <View style={{ gap: 8 }}>
      {options.map((m) => (
        <OptionRow key={m} label={m} on={value === m} onPress={() => { setWriting(false); onChange(m); }} />
      ))}
      {writing ? (
        <TextInput value={custom ? value : ''} onChangeText={onChange} autoFocus placeholder={t('mantra.ownPh')} placeholderTextColor={colors.faint} maxLength={40} style={[fieldStyle, { borderWidth: 1.5, borderColor: colors.ink }]} />
      ) : (
        <View style={styles.links}>
          <Pressable onPress={() => { tap(); setWriting(true); }} hitSlop={8}><Text style={styles.textLink}>{t('mantra.own')}</Text></Pressable>
        </View>
      )}
    </View>
  );
}

/** A goal's colour comes from its area, so the same kind of goal always looks the same. */
const AREA_COLOR: Partial<Record<AreaId, string>> = {
  confidence: okio.role.you, selflove: okio.role.you, love: okio.role.close, friends: okio.role.close,
  money: okio.role.act, career: okio.role.act, study: okio.role.act, body: okio.role.manifest, calm: okio.role.manifest, creative: okio.role.manifest,
};

/** A goal as a bold colour block: area, your words, and your affirmation for it. */
export function GoalCard({ goal, onPress, compact, style, index = 0 }: { goal: Goal; onPress?: () => void; compact?: boolean; style?: ViewStyle; index?: number }) {
  const t = useT();
  const stars = useOkio((s) => starCount(s.entries, goal.id));
  const done = !!goal.achievedAt;
  const bg = done ? colors.ink : AREA_COLOR[goal.area] ?? okio.role.you;
  const fg = done ? colors.white : colors.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [compact && styles.goalCompact, style, pressed && { transform: [{ scale: 0.98 }] }]}>
     <BlobBlock color={bg} pattern={(['rings', 'hatch', 'stars'] as const)[index % 3]} seed={index * 2 + 1} style={compact ? [styles.goal, styles.goalCompact] : styles.goal}>
      <View style={styles.goalTop}>
        <Text style={[styles.area, { color: fg }]}>{areaLabel(goal.area)}</Text>
        {done ? <Text style={styles.achieved}>{t('goals.achieved')}</Text> : null}
      </View>
      <Text style={[styles.goalText, { color: fg }, compact && { fontSize: fs.body, lineHeight: 22 }]} numberOfLines={compact ? 3 : 2}>{goal.text}</Text>
      {goal.affirmations[0] ? <Text style={[styles.goalAff, { color: fg }]} numberOfLines={2}>“{goal.affirmations[0]}”</Text> : null}
      <Text style={[styles.goalStars, { color: fg }]}>✦ {t('goal.stars', { n: stars })}</Text>
     </BlobBlock>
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
  textLink: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline' },
  seg: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.md, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.white, shadowColor: okio.deep, shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.muted },
  add: { height: 56, paddingHorizontal: 20, borderRadius: radius.md, backgroundColor: colors.ink, justifyContent: 'center' },
  addText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.white },
  goal: { padding: 24, gap: 8, minHeight: 160 },
  goalCompact: { width: 220, minHeight: 176 },
  goalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  area: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 1.2, textTransform: 'uppercase', opacity: 0.7 },
  achieved: { fontFamily: fonts.semibold, fontSize: fs.label, color: colors.ink, backgroundColor: okio.lilac, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, overflow: 'hidden' },
  goalText: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 27, letterSpacing: -0.5 },
  goalStars: { fontFamily: fonts.semibold, fontSize: fs.caption, opacity: 0.8 },
  goalAff: { fontFamily: fonts.regular, fontSize: fs.small, lineHeight: 21, opacity: 0.75, marginTop: 'auto' },
});
