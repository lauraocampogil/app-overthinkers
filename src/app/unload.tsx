import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming, Easing } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlobBlock } from '@/components/blob';
import { Mascot } from '@/components/Mascot';
import { BreathButton } from '@/components/ritual';
import { PrimaryButton, success, tap } from '@/components/ui';
import { VoiceInput } from '@/components/VoiceInput';
import { activeGoals, goalOfDay } from '@/data/manifest';
import { hhmm, todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay, eaten, okioLevel, type Thought, type ThoughtKind } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, space, type } from '@/theme';

type Step = 'write' | 'sort' | 'act' | 'want' | 'feed' | 'breathe';

const KINDS: { kind: ThoughtKind; label: string; hint: string; color: string }[] = [
  { kind: 'act', label: 'I can do something', hint: 'It becomes a small step', color: okio.role.act },
  { kind: 'let', label: 'Not in my hands', hint: 'Okio eats it', color: okio.role.close },
  { kind: 'want', label: 'I want this', hint: 'You manifest it', color: okio.role.manifest },
];

/**
 * Empty your head: the core of Okio for overthinkers. Write what's spinning, give each thought a place
 * (act, let go, want), feed the worries to Okio, breathe, done. Two minutes, private, one thing per screen.
 */
export default function Unload() {
  const s = useOkio();
  const m = useMascot();
  const t = todayIso();
  const focus = goalOfDay(s.goals, cycleDay(s.cycleStart, t));
  const [step, setStep] = useState<Step>('write');
  const [raw, setRaw] = useState('');
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [at, setAt] = useState(0);
  const [move, setMove] = useState<string | undefined>();
  const [fed, setFed] = useState(false);
  const [breaths, setBreaths] = useState(0);

  const of = (k: ThoughtKind) => thoughts.filter((x) => x.kind === k);
  const before = eaten(s.entries);
  const after = okioLevel(before + of('let').length);
  const grew = after.level > okioLevel(before).level;

  const order: Step[] = ['write', 'sort', ...(of('act').length ? (['act'] as Step[]) : []), ...(of('want').length ? (['want'] as Step[]) : []), ...(of('let').length ? (['feed'] as Step[]) : []), 'breathe'];
  const next = () => {
    tap();
    setStep(order[order.indexOf(step) + 1] ?? 'breathe');
  };

  const finish = () => {
    const goal = focus && activeGoals(s.goals).some((g) => g.id === focus.id) ? focus : undefined;
    const locked = s.write((x) => ({
      ...x,
      unload: { thoughts: [...(x.unload?.thoughts ?? []), ...thoughts], at: hhmm() },
      ...(move ? { midday: { ...x.midday, goalId: x.midday?.goalId ?? goal?.id, action: move } } : {}),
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
    else {
      const has = (k: ThoughtKind) => list.some((x) => x.kind === k);
      setStep(has('act') ? 'act' : has('want') ? 'want' : has('let') ? 'feed' : 'breathe');
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <View style={styles.track}><View style={[styles.fill, { width: `${((order.indexOf(step) + 1) / order.length) * 100}%` }]} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} hitSlop={12}><Text style={styles.close}>Close</Text></Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {step === 'write' ? (
            <Animated.View entering={FadeInDown.duration(350)} style={styles.stack}>
              <Text style={styles.h1}>What's spinning in your head?</Text>
              <Text style={type.muted}>One thought per line, as messy as it is. Only you see this.</Text>
              <VoiceInput value={raw} onChange={setRaw} autoFocus minHeight={220} placeholder={'I said something weird in the meeting\nWhat if I fail the exam\nI want to feel calmer'} />
              <Text style={styles.tip}>Talking? Say "next" between thoughts.</Text>
            </Animated.View>
          ) : null}

          {step === 'sort' && thoughts[at] ? (
            <Animated.View key={at} entering={FadeInDown.duration(300)} style={styles.stack}>
              <Text style={type.label}>{at + 1} of {thoughts.length}</Text>
              <Text style={styles.h1}>Where does this one go?</Text>
              <View style={styles.thought}><Text style={styles.thoughtText}>{thoughts[at].text}</Text></View>
              {KINDS.map((k) => (
                <Pressable key={k.kind} accessibilityRole="button" onPress={() => sortOne(k.kind)} style={({ pressed }) => [styles.kind, { backgroundColor: k.color }, pressed && { opacity: 0.8 }]}>
                  <Text style={styles.kindLabel}>{k.label}</Text>
                  <Text style={styles.kindHint}>{k.hint}</Text>
                </Pressable>
              ))}
            </Animated.View>
          ) : null}

          {step === 'act' ? (
            <Animated.View entering={FadeInDown.duration(350)} style={styles.stack}>
              <Text style={styles.h1}>Pick one to do today.</Text>
              <Text style={type.muted}>Just one. Doing a small thing quiets the loop more than thinking about all of them.</Text>
              {of('act').map((x) => (
                <Pressable key={x.text} accessibilityRole="radio" accessibilityState={{ selected: move === x.text }} onPress={() => { tap(); setMove(x.text); }} style={[styles.option, move === x.text && styles.optionOn]}>
                  <Text style={[styles.optionText, move === x.text && { color: colors.white }]}>{x.text}</Text>
                </Pressable>
              ))}
            </Animated.View>
          ) : null}

          {step === 'want' ? (
            <Animated.View entering={FadeInDown.duration(350)} style={styles.stack}>
              <Text style={styles.h1}>These are worth wanting.</Text>
              <Text style={type.muted}>Instead of worrying about them, write them as if they already happened. You can do it now or tomorrow morning.</Text>
              {of('want').map((x) => (
                <BlobBlock key={x.text} color={okio.role.manifest} style={styles.want}><Text style={styles.optionText}>{x.text}</Text></BlobBlock>
              ))}
            </Animated.View>
          ) : null}

          {step === 'feed' ? (
            <Animated.View entering={FadeIn.duration(350)} style={[styles.stack, { alignItems: 'center' }]}>
              <Text style={[styles.h1, { textAlign: 'center' }]}>{fed ? `Okio ate ${of('let').length} ${of('let').length === 1 ? 'worry' : 'worries'}.` : 'Give these to Okio.'}</Text>
              <Text style={[type.muted, { textAlign: 'center' }]}>
                {fed ? (grew ? `Okio grew to level ${after.level}.` : `${after.need - after.into} more until Okio grows.`) : "They're not yours to carry. Okio can hold them."}
              </Text>
              <Mascot seed={m.seed} size={170} mood={fed ? 'happy' : 'calm'} color={m.color} bond={m.bond} />
              <View style={styles.worries}>
                {of('let').map((x, i) => <Worry key={x.text} text={x.text} go={fed} delay={i * 180} />)}
              </View>
            </Animated.View>
          ) : null}

          {step === 'breathe' ? (
            <Animated.View entering={FadeInDown.duration(350)} style={[styles.stack, { alignItems: 'center' }]}>
              <Text style={[styles.h1, { textAlign: 'center' }]}>Three slow breaths.</Text>
              <BlobBlock color={okio.role.you} style={styles.mantra}>
                <Text style={[type.overline, { color: colors.ink, opacity: 0.6 }]}>Your mantra</Text>
                <Text style={styles.mantraText}>{s.mantra}</Text>
              </BlobBlock>
              <BreathButton count={breaths} need={3} onBreath={() => setBreaths((n) => n + 1)} />
            </Animated.View>
          ) : null}
        </ScrollView>

        <View style={styles.foot}>
          {step === 'write' ? (
            <PrimaryButton label="Sort my thoughts" disabled={!raw.trim()} onPress={() => {
              const list = raw.split(/\n|\bnext\b[.,]?/i).map((x) => x.trim()).filter(Boolean).slice(0, 12).map((text) => ({ text }));
              setThoughts(list);
              setAt(0);
              next();
            }} />
          ) : null}
          {step === 'act' ? <PrimaryButton label={move ? 'This is my step today' : 'Pick one'} disabled={!move} onPress={next} /> : null}
          {step === 'want' ? <PrimaryButton label="Continue" onPress={next} /> : null}
          {step === 'feed' ? (fed ? <PrimaryButton label="Continue" onPress={next} /> : <PrimaryButton label="Feed Okio" onPress={() => { success(); setFed(true); }} />) : null}
          {step === 'breathe' ? <PrimaryButton label={breaths >= 3 ? 'Done' : 'Skip and finish'} variant={breaths >= 3 ? 'dark' : 'ghost'} onPress={finish} /> : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A worry chip that floats up into Okio and disappears. */
function Worry({ text, go, delay }: { text: string; go: boolean; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (go) p.value = withDelay(delay, withTiming(1, { duration: 650, easing: Easing.in(Easing.cubic) }));
  }, [go, delay, p]);
  const style = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ translateY: -180 * p.value }, { scale: 1 - 0.8 * p.value }] }));
  return (
    <Animated.View style={[styles.worry, style]}>
      <Text style={styles.worryText} numberOfLines={2}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: gutter, paddingTop: 20, paddingBottom: 8 },
  track: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.ink },
  close: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted },
  body: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 32 },
  stack: { gap: space.lg },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  tip: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted },
  thought: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 24, marginBottom: 8 },
  thoughtText: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 28, color: colors.ink },
  kind: { borderRadius: radius.lg, paddingHorizontal: 24, paddingVertical: 18, gap: 2 },
  kindLabel: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  kindHint: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.ink, opacity: 0.65 },
  option: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20 },
  optionOn: { backgroundColor: colors.ink },
  optionText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 22, color: colors.ink },
  want: { borderRadius: radius.lg, padding: 20 },
  worries: { alignSelf: 'stretch', gap: 8 },
  worry: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 20, paddingVertical: 14, alignSelf: 'center' },
  worryText: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.ink },
  mantra: { alignSelf: 'stretch', borderRadius: radius.lg, padding: 28, gap: 8 },
  mantraText: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 28, color: colors.ink },
  foot: { paddingHorizontal: gutter, paddingBottom: 12, paddingTop: 8 },
});
