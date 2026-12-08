import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlobBlock } from '@/components/blob';
import { Mascot } from '@/components/Mascot';
import { BreathButton } from '@/components/ritual';
import { fieldStyle, PrimaryButton, soft, success, tap } from '@/components/ui';
import { VoiceInput } from '@/components/VoiceInput';
import { FEELINGS } from '@/data/feelings';
import { goalOfDay, moveFor } from '@/data/manifest';
import { useT, type Key } from '@/i18n';
import { hhmm, parse, todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay, dueWorries, worryStats, type JournalWhen, type Thought, type ThoughtKind } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, space, type } from '@/theme';

type Step = 'feel' | 'dump' | 'sort' | 'step' | 'when' | 'kept' | 'want' | 'check' | 'tomorrow' | 'good' | 'breathe';

const KINDS: { kind: ThoughtKind; label: Key; hint: Key; color: string }[] = [
  { kind: 'act', label: 'sort.act', hint: 'sort.actHint', color: okio.role.act },
  { kind: 'let', label: 'sort.let', hint: 'sort.letHint', color: okio.role.close },
  { kind: 'want', label: 'sort.want', hint: 'sort.wantHint', color: okio.role.manifest },
];
const WHENS: Key[] = ['when.morning', 'when.lunch', 'when.afternoon', 'when.evening'];

/**
 * Your page: Okio's one daily practice, 2–3 minutes, one question per screen.
 * Morning: name the feeling → empty your head → sort each thought → one step, and when → Okio keeps the
 * worries (postponed, checked in 3 days) → three breaths.
 * Evening: name the feeling → did the kept worries happen? → what's left for tomorrow (specific, so the
 * head can rest) → one good thing → three breaths.
 */
export default function PageScreen() {
  const t = useT();
  const { when: raw } = useLocalSearchParams<{ when: string }>();
  const when: JournalWhen = raw === 'morning' ? 'morning' : 'evening';
  const s = useOkio();
  const m = useMascot();
  const today = todayIso();
  const goal = goalOfDay(s.goals, cycleDay(s.cycleStart, today));
  const prev = s.entries[today]?.journal?.[when];
  const due = useMemo(() => dueWorries(s.worries, today), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [step, setStep] = useState<Step>('feel');
  const [feeling, setFeeling] = useState<string | undefined>(prev?.feeling);
  const [raw2, setRaw2] = useState('');
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [at, setAt] = useState(0);
  const [stepText, setStepText] = useState<string | undefined>(prev?.step?.text);
  const [own, setOwn] = useState('');
  const [whenKey, setWhenKey] = useState<string | undefined>(prev?.step?.when);
  const [checkAt, setCheckAt] = useState(0);
  const [tomorrow, setTomorrow] = useState(prev?.tomorrow ?? '');
  const [good, setGood] = useState(prev?.good ?? '');
  const [breaths, setBreaths] = useState(0);

  const of = (k: ThoughtKind) => thoughts.filter((x) => x.kind === k);
  const order: Step[] =
    when === 'morning'
      ? ['feel', 'dump', ...(thoughts.length ? (['sort'] as Step[]) : []), 'step', 'when', ...(of('let').length ? (['kept'] as Step[]) : []), ...(of('want').length ? (['want'] as Step[]) : []), 'breathe']
      : ['feel', ...(due.length ? (['check'] as Step[]) : []), 'tomorrow', 'good', 'breathe'];
  const idx = Math.max(0, order.indexOf(step));
  const go = (next?: Step) => {
    soft();
    setStep(next ?? order[idx + 1] ?? 'breathe');
  };
  const back = () => {
    tap();
    if (step === 'sort' && at > 0) return setAt(at - 1);
    if (step === 'check' && checkAt > 0) return setCheckAt(checkAt - 1);
    if (idx > 0) setStep(order[idx - 1]);
    else router.back();
  };

  const finish = () => {
    if (of('let').length) s.keepWorries(of('let').map((x) => x.text));
    const locked = s.write((x) => ({
      ...x,
      journal: {
        ...x.journal,
        [when]: {
          feeling,
          thoughts: thoughts.length ? thoughts : prev?.thoughts,
          step: when === 'morning' && stepText ? { text: stepText, when: whenKey, done: prev?.step?.done } : prev?.step,
          tomorrow: tomorrow.trim() || undefined,
          good: good.trim() || undefined,
          at: hhmm(),
        },
      },
    }));
    success();
    if (locked) router.replace('/celebrate');
    else router.back();
  };

  const sortOne = (kind: ThoughtKind) => {
    tap();
    const list = thoughts.map((x, i) => (i === at ? { ...x, kind } : x));
    setThoughts(list);
    if (at + 1 < list.length) setAt(at + 1);
    else go('step');
  };

  const stats = worryStats(s.worries);
  const stepOptions = [...new Set([...of('act').map((x) => x.text), moveFor(goal, cycleDay(s.cycleStart, today))])].slice(0, 4);

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={back} hitSlop={12}><Text style={styles.link}>{t('common.back')}</Text></Pressable>
          <View style={styles.track}><View style={[styles.fill, { width: `${((idx + 1) / order.length) * 100}%` }]} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}><Text style={styles.link}>{t('common.close')}</Text></Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={type.label}>{t(when === 'morning' ? 'page.morning' : 'page.evening')}</Text>

          {step === 'feel' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={styles.stack}>
              <Text style={styles.h1}>{t('page.feel')}</Text>
              <Text style={type.muted}>{t('page.feelSub')}</Text>
              <View style={styles.wrap}>
                {FEELINGS.map((f) => (
                  <Pressable key={f.id} accessibilityRole="radio" accessibilityState={{ selected: feeling === f.id }} onPress={() => { tap(); setFeeling(f.id); }} style={[styles.feel, { backgroundColor: f.color }, feeling === f.id && styles.feelOn]}>
                    <Text style={styles.feelText}>{t(f.key)}</Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ) : null}

          {step === 'dump' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={styles.stack}>
              <Text style={styles.h1}>{t('page.dump')}</Text>
              <Text style={type.muted}>{t('page.dumpSub')}</Text>
              <VoiceInput value={raw2} onChange={setRaw2} minHeight={200} placeholder={t('page.dumpPh')} />
              <Text style={styles.tip}>{t('page.dumpTip')}</Text>
            </Animated.View>
          ) : null}

          {step === 'sort' && thoughts[at] ? (
            <Animated.View key={at} entering={FadeInDown.duration(400)} style={styles.stack}>
              <Text style={type.label}>{t('page.sortCount', { i: at + 1, n: thoughts.length })}</Text>
              <Text style={styles.h1}>{t('page.sort')}</Text>
              <View style={styles.thought}><Text style={styles.thoughtText}>{thoughts[at].text}</Text></View>
              {KINDS.map((k) => (
                <Pressable key={k.kind} accessibilityRole="button" onPress={() => sortOne(k.kind)} style={({ pressed }) => [styles.kind, { backgroundColor: k.color }, pressed && { transform: [{ scale: 0.98 }] }]}>
                  <Text style={styles.kindLabel}>{t(k.label)}</Text>
                  <Text style={styles.kindHint}>{t(k.hint)}</Text>
                </Pressable>
              ))}
            </Animated.View>
          ) : null}

          {step === 'step' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={styles.stack}>
              <Text style={styles.h1}>{t('page.step')}</Text>
              <Text style={type.muted}>{t('page.stepSub')}</Text>
              {stepOptions.map((x) => (
                <Option key={x} label={x} on={stepText === x} onPress={() => { setStepText(x); setOwn(''); }} />
              ))}
              <TextInput value={own} onChangeText={(v) => { setOwn(v); setStepText(v.trim() || undefined); }} placeholder={t('page.stepOwnPh')} placeholderTextColor={colors.faint} style={[fieldStyle, own ? { borderWidth: 1.5, borderColor: colors.ink } : null]} />
            </Animated.View>
          ) : null}

          {step === 'when' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={styles.stack}>
              <Text style={styles.h1}>{t('page.when')}</Text>
              <Text style={type.muted}>{t('page.whenSub')}</Text>
              <View style={styles.stepCard}><Text style={styles.optionText}>{stepText}</Text></View>
              {WHENS.map((k) => (
                <Option key={k} label={t(k)} on={whenKey === k} onPress={() => setWhenKey(k)} />
              ))}
            </Animated.View>
          ) : null}

          {step === 'kept' ? <Kept texts={of('let').map((x) => x.text)} seed={m.seed} color={m.color} bond={m.bond} /> : null}

          {step === 'want' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={styles.stack}>
              <Text style={styles.h1}>{t('page.want')}</Text>
              <Text style={type.muted}>{t('page.wantSub')}</Text>
              {of('want').map((x) => (
                <BlobBlock key={x.text} color={okio.role.manifest} style={styles.want}><Text style={styles.optionText}>{x.text}</Text></BlobBlock>
              ))}
            </Animated.View>
          ) : null}

          {step === 'check' && due[checkAt] ? (
            <Animated.View key={checkAt} entering={FadeInDown.duration(400)} style={styles.stack}>
              <Text style={type.label}>{t('page.sortCount', { i: checkAt + 1, n: due.length })}</Text>
              <Text style={styles.h1}>{t('page.check')}</Text>
              <Text style={type.muted}>{t('page.checkSub', { date: parse(due[checkAt].keptOn).toLocaleDateString(t.locale, { weekday: 'long', day: 'numeric', month: 'long' }) })}</Text>
              <View style={styles.thought}><Text style={styles.thoughtText}>{due[checkAt].text}</Text></View>
              {(['no', 'better', 'yes'] as const).map((o) => (
                <Option key={o} label={t(`check.${o}`)} on={false} onPress={() => {
                  s.answerWorry(due[checkAt].id, o);
                  if (checkAt + 1 < due.length) setCheckAt(checkAt + 1);
                  else go('tomorrow');
                }} />
              ))}
              {stats.checked ? <Text style={styles.tip}>{t('page.checkResult', { didnt: stats.didnt, checked: stats.checked })}</Text> : null}
            </Animated.View>
          ) : null}

          {step === 'tomorrow' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={styles.stack}>
              <Text style={styles.h1}>{t('page.tomorrow')}</Text>
              <Text style={type.muted}>{t('page.tomorrowSub')}</Text>
              <VoiceInput value={tomorrow} onChange={setTomorrow} minHeight={180} placeholder={t('page.tomorrowPh')} />
            </Animated.View>
          ) : null}

          {step === 'good' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={styles.stack}>
              <Text style={styles.h1}>{t('page.good')}</Text>
              <Text style={type.muted}>{t('page.goodSub')}</Text>
              <VoiceInput value={good} onChange={setGood} minHeight={120} placeholder={t('page.goodPh')} />
            </Animated.View>
          ) : null}

          {step === 'breathe' ? (
            <Animated.View entering={FadeIn.duration(600)} style={[styles.stack, { alignItems: 'center' }]}>
              <Text style={[styles.h1, { textAlign: 'center' }]}>{t('page.breathe')}</Text>
              {s.mantra ? <Text style={styles.mantra}>“{s.mantra}”</Text> : null}
              <BreathButton count={breaths} need={3} onBreath={() => setBreaths((n) => n + 1)} />
            </Animated.View>
          ) : null}
        </ScrollView>

        <View style={styles.foot}>
          {step === 'feel' ? <PrimaryButton label={t('common.continue')} disabled={!feeling} onPress={() => go()} /> : null}
          {step === 'dump' ? (
            raw2.trim() ? (
              <PrimaryButton label={t('page.dumpCta')} onPress={() => {
                const list = raw2.split(/\n|\bnext\b[.,]?|\bsiguiente\b[.,]?|\bsuivant\b[.,]?|\bvolgende\b[.,]?/i).map((x) => x.trim()).filter(Boolean).slice(0, 12).map((text) => ({ text }));
                setThoughts(list);
                setAt(0);
                go('sort');
              }} />
            ) : (
              <PrimaryButton variant="ghost" label={t('page.dumpSkip')} onPress={() => go('step')} />
            )
          ) : null}
          {step === 'step' ? <PrimaryButton label={t('common.continue')} disabled={!stepText} onPress={() => go()} /> : null}
          {step === 'when' ? <PrimaryButton label={t('common.continue')} disabled={!whenKey} onPress={() => go()} /> : null}
          {step === 'kept' || step === 'want' ? <PrimaryButton label={t('common.continue')} onPress={() => go()} /> : null}
          {step === 'tomorrow' ? <PrimaryButton label={tomorrow.trim() ? t('common.continue') : t('common.skip')} variant={tomorrow.trim() ? 'dark' : 'ghost'} onPress={() => go()} /> : null}
          {step === 'good' ? <PrimaryButton label={good.trim() ? t('common.continue') : t('common.skip')} variant={good.trim() ? 'dark' : 'ghost'} onPress={() => go()} /> : null}
          {step === 'breathe' ? <PrimaryButton label={t('page.finish')} variant={breaths >= 3 ? 'dark' : 'ghost'} onPress={finish} /> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && { transform: [{ scale: 0.98 }] }]}>
      <Text style={[styles.optionText, on && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

/** Okio takes the worries: they float into it and it keeps them until it's time to check. */
function Kept({ texts, seed, color, bond }: { texts: string[]; seed: string; color: number; bond: number }) {
  const t = useT();
  const [given, setGiven] = useState(false);
  return (
    <Animated.View entering={FadeIn.duration(500)} style={[styles.stack, { alignItems: 'center' }]}>
      <Text style={[styles.h1, { textAlign: 'center' }]}>{t('page.kept')}</Text>
      <Text style={[type.muted, { textAlign: 'center' }]}>{t('page.keptSub')}</Text>
      <Mascot seed={seed} size={160} mood={given ? 'happy' : 'calm'} color={color} bond={bond} />
      <View style={{ alignSelf: 'stretch', gap: 8 }}>
        {texts.map((x, i) => <Worry key={x} text={x} go={given} delay={i * 200} />)}
      </View>
      {!given ? (
        <Pressable accessibilityRole="button" onPress={() => { success(); setGiven(true); }} style={styles.give}>
          <Text style={styles.giveText}>{t('page.keptCta')}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

function Worry({ text, go, delay }: { text: string; go: boolean; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (go) p.value = withDelay(delay, withTiming(1, { duration: 700, easing: Easing.in(Easing.cubic) }));
  }, [go, delay, p]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ translateY: -170 * p.value }, { scale: 1 - 0.8 * p.value }] }));
  return (
    <Animated.View style={[styles.worry, style]}>
      <Text style={styles.worryText} numberOfLines={2}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 8 },
  track: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.ink },
  link: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted },
  body: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 32, gap: space.lg },
  stack: { gap: space.lg },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  tip: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  feel: { paddingHorizontal: 20, height: 52, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  feelOn: { borderColor: colors.ink },
  feelText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  thought: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 24 },
  thoughtText: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 28, color: colors.ink },
  kind: { borderRadius: radius.lg, paddingHorizontal: 24, paddingVertical: 18, gap: 2 },
  kindLabel: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  kindHint: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.ink, opacity: 0.65 },
  option: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 20, paddingVertical: 18 },
  optionOn: { backgroundColor: colors.ink },
  optionText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 22, color: colors.ink },
  stepCard: { backgroundColor: okio.role.act, borderRadius: radius.lg, padding: 20 },
  want: { borderRadius: radius.lg, padding: 20 },
  worry: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 14, alignSelf: 'center' },
  worryText: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.ink },
  give: { backgroundColor: okio.role.close, borderRadius: radius.pill, paddingHorizontal: 24, height: 52, justifyContent: 'center', marginTop: 8 },
  giveText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  mantra: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 28, color: colors.ink, textAlign: 'center' },
  foot: { paddingHorizontal: gutter, paddingBottom: 8, paddingTop: 8 },
});
