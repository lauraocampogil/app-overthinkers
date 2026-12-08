import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AffirmationPicker, MantraPicker, OkioGradient, OptionRow } from '@/components/goal';
import { CheckIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { Chip, fieldStyle, PrimaryButton, success, tap } from '@/components/ui';
import { AREAS, isUnsafeGoal, KIT, REMINDER_TIMES, suggestAffirmations, type AreaId } from '@/data/manifest';
import { askPermission } from '@/lib/notifications';
import { DEFAULT_REMINDERS, useOkio } from '@/store/okio';
import { colors, fonts, gutter, okio, type } from '@/theme';

/**
 * A short conversation, one question per screen, mostly taps (like Stella's quiz, but about 2 minutes).
 * It ends by "building" the person's plan and revealing their Okio, then the trial paywall: the moment
 * people have invested in something that is clearly theirs.
 */
type Step = 'hello' | 'name' | 'age' | 'area' | 'goal' | 'why' | 'affirm' | 'mantra' | 'how' | 'remind' | 'future' | 'build' | 'reveal';
const STEPS: Step[] = ['hello', 'name', 'age', 'area', 'goal', 'why', 'affirm', 'mantra', 'how', 'remind', 'future', 'build', 'reveal'];
const QUESTIONS = STEPS.length - 3; // progress counts the questions only

export default function Onboarding() {
  const seed = useOkio((s) => s.seed) || 'okio';
  const finish = useOkio((s) => s.finishOnboarding);
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const [name, setName] = useState('');
  const [minor, setMinor] = useState<boolean | null>(null);
  const [area, setArea] = useState<AreaId | null>(null);
  const [goal, setGoal] = useState('');
  const [why, setWhy] = useState('');
  const [bold, setBold] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [mantra, setMantra] = useState('');
  const [morning, setMorning] = useState('08:30');
  const [evening, setEvening] = useState(false);
  const [future, setFuture] = useState('');

  const first = name.trim() || 'you';
  const futureName = future.trim() || `Future ${name.trim() || 'me'}`;
  const unsafe = isUnsafeGoal(goal);
  const kit = area ? KIT[area] : null;

  // Pre-select the first believable affirmation when the area is chosen, so most people just tap Continue.
  useEffect(() => {
    if (area && picked.length === 0) setPicked([suggestAffirmations(area, bold)[0]]);
  }, [area]); // eslint-disable-line react-hooks/exhaustive-deps

  const can: Record<Step, boolean> = {
    hello: true,
    name: !!name.trim(),
    age: minor !== null,
    area: !!area,
    goal: goal.trim().length >= 4 && !unsafe,
    why: true,
    affirm: picked.length > 0,
    mantra: mantra.trim().length >= 2,
    how: true,
    remind: true,
    future: true,
    build: false,
    reveal: true,
  };

  const next = async () => {
    tap();
    if (step === 'remind') await askPermission();
    if (step === 'reveal') {
      finish({
        name: name.trim(),
        minor: !!minor,
        futureName,
        mantra: mantra.trim(),
        bold,
        goal: { area: area ?? 'selflove', text: goal.trim(), why: why.trim() || undefined, affirmations: picked },
        reminders: { ...DEFAULT_REMINDERS, morning: { on: true, time: morning }, evening: { ...DEFAULT_REMINDERS.evening, on: evening } },
      });
      router.replace({ pathname: '/paywall', params: { from: 'onboarding' } });
      return;
    }
    setI(i + 1);
  };

  // The "building your plan" screen moves on by itself.
  useEffect(() => {
    if (step !== 'build') return;
    const t = setTimeout(() => {
      success();
      setI((x) => x + 1);
    }, 3200);
    return () => clearTimeout(t);
  }, [step]);

  const label: Partial<Record<Step, string>> = { hello: "Let's start", why: why.trim() ? 'Continue' : 'Skip for now', future: 'Continue', reveal: 'See my plan' };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {step !== 'hello' && step !== 'build' && step !== 'reveal' ? (
          <View style={styles.top}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setI(i - 1)} hitSlop={12} style={styles.backBtn}>
              <Text style={styles.back}>‹</Text>
            </Pressable>
            <Progress value={i / QUESTIONS} />
          </View>
        ) : null}

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" key={step}>
          {step === 'hello' ? (
            <Animated.View entering={FadeIn.duration(500)} style={{ alignItems: 'center', gap: 16, paddingTop: 48 }}>
              <Mascot seed={seed} size={200} mood="calm" color={0} bond={0} />
              <Text style={[styles.h1, { textAlign: 'center' }]}>Write it. Say it.{'\n'}Become it.</Text>
              <Text style={[type.muted, { textAlign: 'center', maxWidth: 300, fontSize: 16, lineHeight: 23 }]}>Your goals, a mantra and affirmations that feel true, every day. This is Okio. It's grey for now and gets its colours as you show up.</Text>
            </Animated.View>
          ) : null}

          {step === 'name' ? (
            <Ask title="Hi, I'm Okio. What should I call you?">
              <TextInput value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={colors.faint} style={[fieldStyle, styles.big]} autoFocus autoCapitalize="words" onSubmitEditing={() => can.name && next()} returnKeyType="next" />
            </Ask>
          ) : null}

          {step === 'age' ? (
            <Ask title={`Nice to meet you, ${first}. How old are you?`} sub="So I can keep things right for your age.">
              <OptionRow label="Under 18" on={minor === true} onPress={() => setMinor(true)} />
              <OptionRow label="18 or older" on={minor === false} onPress={() => setMinor(false)} />
            </Ask>
          ) : null}

          {step === 'area' ? (
            <Ask title="What do you want to manifest first?" sub="Pick one. You can add more goals later.">
              <View style={styles.wrap}>
                {AREAS.map((a) => (
                  <Chip key={a.id} label={a.label} on={area === a.id} onPress={() => { setArea(a.id); setPicked([suggestAffirmations(a.id, bold)[0]]); }} />
                ))}
              </View>
            </Ask>
          ) : null}

          {step === 'goal' ? (
            <Ask title="Write it in your own words." sub="Specific works best: what, and ideally by when.">
              <TextInput value={goal} onChangeText={setGoal} placeholder={kit?.example ?? 'My goal'} placeholderTextColor={colors.faint} style={[fieldStyle, styles.big, { minHeight: 120, textAlignVertical: 'top' }]} multiline autoFocus />
              {unsafe ? <Text style={styles.warn}>Okio keeps goals about how you feel, not numbers on a scale. Try "{KIT.body.example}".</Text> : null}
            </Ask>
          ) : null}

          {step === 'why' ? (
            <Ask title="Why does it matter to you?" sub="One line. On hard days, this is what I'll remind you of.">
              <TextInput value={why} onChangeText={setWhy} placeholder="Because I want to feel free and proud of myself" placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 96, textAlignVertical: 'top' }]} multiline autoFocus />
            </Ask>
          ) : null}

          {step === 'affirm' && area ? (
            <Ask title="Which affirmation feels true for you right now?" sub="Pick one or two. Say it, and it should feel right, not like a lie.">
              <AffirmationPicker area={area} bold={bold} setBold={setBold} picked={picked} setPicked={setPicked} />
            </Ask>
          ) : null}

          {step === 'mantra' ? (
            <Ask title="Now your mantra." sub="A few words to come back to all day. It goes on your home screen and your reminders.">
              <MantraPicker area={area ?? undefined} value={mantra} onChange={setMantra} />
            </Ask>
          ) : null}

          {step === 'how' ? (
            <Ask title="How Okio works" sub="Built on what the research says, not just good vibes.">
              <How n="1" title="Manifest it" body="Each morning, write one goal as if it already happened." />
              <How n="2" title="Say it so you believe it" body="Affirmations that feel true work better than ones that feel like a lie." />
              <How n="3" title="Plan the hard moment" body={'Picture it done, then decide: "if this gets in the way, I\'ll do that". Dreaming plus a plan beats dreaming alone.'} />
              <How n="4" title="One minute is enough" body="One ritual a day counts. Okio gets more colour every day you show up." />
            </Ask>
          ) : null}

          {step === 'remind' ? (
            <Ask title="When should I send your mantra?" sub="One gentle reminder a day. Never guilt, ever.">
              <View style={styles.wrap}>
                {REMINDER_TIMES.morning.map((t) => (
                  <Chip key={t} label={t} on={morning === t} onPress={() => setMorning(t)} />
                ))}
              </View>
              <OptionRow label="Also a reminder in the evening" sub="To close the day with one good thing." on={evening} onPress={() => setEvening(!evening)} />
              <View style={styles.preview}>
                <Text style={styles.previewApp}>OKIO · now</Text>
                <Text style={styles.previewText} numberOfLines={2}>{mantra || 'Calm, clear, unstoppable'}. Today: {goal || 'your goal'}</Text>
              </View>
            </Ask>
          ) : null}

          {step === 'future' ? (
            <Ask title="Last one: what do we call your future self?" sub="Your morning notes will be signed with this name.">
              <TextInput value={future} onChangeText={setFuture} placeholder={`Future ${name.trim() || 'me'}`} placeholderTextColor={colors.faint} style={[fieldStyle, styles.big]} autoFocus onSubmitEditing={next} returnKeyType="done" />
            </Ask>
          ) : null}

          {step === 'build' ? <Building name={first} /> : null}

          {step === 'reveal' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={{ gap: 16, paddingTop: 24 }}>
              <OkioGradient style={styles.reveal}>
                <Mascot seed={seed} size={140} mood="happy" color={0.6} bond={0.3} />
                <Text style={styles.revealLabel}>YOUR MANTRA</Text>
                <Text style={styles.revealMantra}>{mantra}</Text>
              </OkioGradient>
              <View style={styles.sum}>
                <Text style={type.label}>Goal</Text>
                <Text style={styles.sumText}>{goal}</Text>
                <Text style={[type.label, { marginTop: 8 }]}>Your affirmation</Text>
                <Text style={styles.sumText}>“{picked[0]}”</Text>
                <Text style={[type.label, { marginTop: 8 }]}>Every day at {morning}</Text>
                <Text style={styles.sumText}>A note from {futureName}, one small move, and Okio getting its colours.</Text>
              </View>
            </Animated.View>
          ) : null}
        </ScrollView>

        {step !== 'build' ? (
          <View style={styles.foot}>
            <PrimaryButton label={label[step] ?? 'Continue'} onPress={next} disabled={!can[step]} />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Ask({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.duration(350)} style={{ gap: 12 }}>
      <Text style={styles.h2}>{title}</Text>
      {sub ? <Text style={[type.muted, { marginTop: -4, marginBottom: 8 }]}>{sub}</Text> : null}
      {children}
    </Animated.View>
  );
}

function How({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <View style={styles.how}>
      <View style={styles.howNum}><Text style={styles.howNumText}>{n}</Text></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={type.bodyStrong}>{title}</Text>
        <Text style={type.muted}>{body}</Text>
      </View>
    </View>
  );
}

function Progress({ value }: { value: number }) {
  const w = useSharedValue(value);
  useEffect(() => {
    w.value = withTiming(Math.min(1, value), { duration: 300 });
  }, [value, w]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, st]} />
    </View>
  );
}

/** "Building your plan": three lines tick one after another while Okio wakes up. */
function Building({ name }: { name: string }) {
  const lines = ['Turning your goal into today’s steps', 'Choosing your affirmations', 'Writing your first note'];
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((x) => Math.min(lines.length, x + 1)), 900);
    return () => clearInterval(id);
  }, [lines.length]);
  const seed = useOkio((s) => s.seed) || 'okio';
  return (
    <View style={{ alignItems: 'center', gap: 24, paddingTop: 64 }}>
      <Mascot seed={seed} size={160} mood="calm" color={n / 6} bond={0} />
      <Text style={[styles.h2, { textAlign: 'center' }]}>Making Okio yours, {name}…</Text>
      <View style={{ gap: 12, alignSelf: 'stretch' }}>
        {lines.map((l, i) => (
          <View key={l} style={styles.buildRow}>
            <View style={[styles.buildDot, i < n && { backgroundColor: okio.blue, borderColor: okio.blue }]}>{i < n ? <CheckIcon size={12} /> : null}</View>
            <Text style={[type.bodyStrong, { color: i < n ? colors.ink : colors.faint }]}>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: gutter, height: 48 },
  backBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  back: { fontFamily: fonts.medium, fontSize: 30, lineHeight: 32, color: colors.ink },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.card, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: okio.blue },
  body: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 32, gap: 16 },
  h1: { fontFamily: fonts.semibold, fontSize: 38, lineHeight: 42, letterSpacing: -1.5, color: colors.ink },
  h2: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -1.1, color: colors.ink },
  big: { fontFamily: fonts.semibold, fontSize: 22, letterSpacing: -0.5, minHeight: 64 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warn: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.danger },
  how: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: 20, backgroundColor: colors.card },
  howNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: okio.blue, alignItems: 'center', justifyContent: 'center' },
  howNumText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.white },
  preview: { marginTop: 8, borderRadius: 20, padding: 14, backgroundColor: '#F2F2F7', gap: 4 },
  previewApp: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.muted },
  previewText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.ink },
  buildRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.card },
  buildDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  reveal: { borderRadius: 32, padding: 24, alignItems: 'center', gap: 4 },
  revealLabel: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.2, color: 'rgba(255,255,255,0.8)', marginTop: 8 },
  revealMantra: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -1, color: colors.white, textAlign: 'center' },
  sum: { borderRadius: 24, padding: 20, backgroundColor: colors.card, gap: 2 },
  sumText: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, color: colors.ink },
  foot: { paddingHorizontal: gutter, paddingBottom: 8, paddingTop: 8 },
});
