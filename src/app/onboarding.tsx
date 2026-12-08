import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AffirmationPicker, MantraPicker, OptionRow } from '@/components/goal';
import { CheckIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { TimePicker } from '@/components/TimePicker';
import { BlobBlock } from '@/components/blob';
import { Ambient, Chip, fieldStyle, PrimaryButton, success, tap } from '@/components/ui';
import { AREAS, isUnsafeGoal, KIT, suggestAffirmations, TOP_AREAS, type AreaId } from '@/data/manifest';
import { askPermission } from '@/lib/notifications';
import { DEFAULT_REMINDERS, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, onGradient, radius, type } from '@/theme';

/**
 * A short conversation, one question per screen, mostly taps (like Stella's quiz, but about 2 minutes).
 * It ends by "building" the person's plan and revealing their Okio, then the trial paywall: the moment
 * people have invested in something that is clearly theirs.
 */
type Step = 'hello' | 'name' | 'age' | 'area' | 'goal' | 'why' | 'affirm' | 'mantra' | 'how' | 'journal' | 'remind' | 'build' | 'reveal';
/** Hick's law: one question per screen, at most six options, one button. */
const STEPS: Step[] = ['hello', 'name', 'age', 'area', 'goal', 'why', 'affirm', 'mantra', 'how', 'journal', 'remind', 'build', 'reveal'];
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
  const [jt, setJt] = useState<'morning' | 'evening' | 'both' | null>(null);
  const [more, setMore] = useState(false);

  const first = name.trim() || 'you';
  const futureName = `Future ${name.trim() || 'me'}`;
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
    journal: !!jt,
    remind: true,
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
        reminders: jt === 'evening'
          ? { ...DEFAULT_REMINDERS, morning: { ...DEFAULT_REMINDERS.morning, on: false }, evening: { on: true, time: morning } }
          : { ...DEFAULT_REMINDERS, morning: { on: true, time: morning }, evening: { ...DEFAULT_REMINDERS.evening, on: jt === 'both' } },
      });
      useOkio.getState().setJournalTime(jt ?? 'evening');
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

  const label: Partial<Record<Step, string>> = { hello: "Let's start", why: why.trim() ? 'Continue' : 'Skip', reveal: 'See my plan' };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <Ambient />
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
              <Text style={[type.muted, { textAlign: 'center', maxWidth: 280, fontSize: fs.body, lineHeight: 23 }]}>Your goals, your mantra, every day.</Text>
            </Animated.View>
          ) : null}

          {step === 'name' ? (
            <Ask title="Hi, I'm Okio. What should I call you?">
              <TextInput value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={colors.faint} style={[fieldStyle, styles.big]} autoFocus autoCapitalize="words" onSubmitEditing={() => can.name && next()} returnKeyType="next" />
            </Ask>
          ) : null}

          {step === 'age' ? (
            <Ask title={`Nice to meet you, ${first}. How old are you?`}>
              <OptionRow label="Under 18" on={minor === true} onPress={() => setMinor(true)} />
              <OptionRow label="18 or older" on={minor === false} onPress={() => setMinor(false)} />
            </Ask>
          ) : null}

          {step === 'area' ? (
            <Ask title="What do you want to manifest first?" sub="Pick one. You can add more later.">
              <View style={styles.wrap}>
                {AREAS.filter((a) => more || TOP_AREAS.includes(a.id) || a.id === area).map((a) => (
                  <Chip key={a.id} label={a.label} on={area === a.id} onPress={() => { setArea(a.id); setPicked([suggestAffirmations(a.id, bold)[0]]); }} />
                ))}
                {!more ? <Chip label="More" on={false} onPress={() => setMore(true)} /> : null}
              </View>
            </Ask>
          ) : null}

          {step === 'goal' ? (
            <Ask title="What's the goal, in your words?" sub="Okio turns it into your mantra, your affirmations and one small step a day. Short and specific works best.">
              <TextInput value={goal} onChangeText={setGoal} placeholder={kit?.example ?? 'My goal'} placeholderTextColor={colors.faint} style={[fieldStyle, styles.big, { minHeight: 120, textAlignVertical: 'top' }]} multiline autoFocus />
              {unsafe ? <Text style={styles.warn}>Okio keeps goals about how you feel, not numbers on a scale. Try "{KIT.body.example}".</Text> : null}
            </Ask>
          ) : null}

          {step === 'why' ? (
            <Ask title="Why does it matter to you?" sub="Optional. I'll remind you on hard days.">
              <TextInput value={why} onChangeText={setWhy} placeholder="Because I want to feel free and proud of myself" placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 96, textAlignVertical: 'top' }]} multiline autoFocus />
            </Ask>
          ) : null}

          {step === 'affirm' && area ? (
            <Ask title="Pick the one that feels true." sub="You'll read it each morning. If it feels believable, your mind stops arguing with it.">
              <AffirmationPicker area={area} bold={bold} setBold={setBold} picked={picked} setPicked={setPicked} />
            </Ask>
          ) : null}

          {step === 'mantra' ? (
            <Ask title="Now pick your mantra." sub="Words to come back to all day.">
              <MantraPicker area={area ?? undefined} value={mantra} onChange={setMantra} />
            </Ask>
          ) : null}

          {step === 'how' ? (
            <Ask title="How Okio quiets your head." sub="A few minutes a day, one thing at a time.">
              <How n="1" title="Empty your head: Okio sorts what to do and what to let go" />
              <How n="2" title="A guided journal page you can write or say" />
              <How n="3" title="Your mantra and one small step to your goal" />
            </Ask>
          ) : null}

          {step === 'journal' ? (
            <Ask title="When do you want to journal?" sub="Mornings clear your head for the day. Evenings help you switch off before sleep.">
              <OptionRow label="In the morning" on={jt === 'morning'} onPress={() => { setJt('morning'); setMorning('08:30'); }} />
              <OptionRow label="In the evening" on={jt === 'evening'} onPress={() => { setJt('evening'); setMorning('21:30'); }} />
              <OptionRow label="Both" on={jt === 'both'} onPress={() => { setJt('both'); setMorning('08:30'); }} />
            </Ask>
          ) : null}

          {step === 'remind' ? (
            <Ask title={jt === 'evening' ? 'When should I remind you tonight?' : 'When should I send your mantra?'} sub="One quiet note a day, at the time you choose.">
              <TimePicker value={morning} onChange={setMorning} />
              <View style={styles.preview}>
                <Text style={styles.previewApp}>OKIO · now</Text>
                <Text style={styles.previewText} numberOfLines={2}>{mantra || 'Calm, clear, unstoppable'}. Today: {goal || 'your goal'}</Text>
              </View>
            </Ask>
          ) : null}

          {step === 'build' ? <Building name={first} /> : null}

          {step === 'reveal' ? (
            <Animated.View entering={FadeInDown.duration(500)} style={{ gap: 16, paddingTop: 24 }}>
              <Mascot seed={seed} size={150} mood="happy" color={0.6} bond={0.3} />
              <BlobBlock color={okio.violet} pattern="stars" seed={3} style={styles.reveal}>
                <Text style={[type.overline, { color: colors.ink, opacity: 0.6 }]}>Your mantra</Text>
                <Text style={styles.revealMantra}>{mantra}</Text>
              </BlobBlock>
              <View style={styles.sum}>
                <Text style={type.label}>Goal</Text>
                <Text style={styles.sumText}>{goal}</Text>
                <Text style={[type.label, { marginTop: 8 }]}>Your affirmation</Text>
                <Text style={styles.sumText}>“{picked[0]}”</Text>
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

function How({ n, title }: { n: string; title: string }) {
  return (
    <View style={styles.how}>
      <View style={styles.howNum}><Text style={styles.howNumText}>{n}</Text></View>
      <Text style={[type.bodyStrong, { flex: 1, fontSize: fs.body }]}>{title}</Text>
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
  const lines = ['Your goal', 'Your affirmation', 'Your first note'];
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
            <View style={[styles.buildDot, i < n && { backgroundColor: colors.ink, borderColor: colors.ink }]}>{i < n ? <CheckIcon size={12} /> : null}</View>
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
  back: { fontFamily: fonts.medium, fontSize: fs.title, lineHeight: 32, color: colors.ink },
  track: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.cardDeep, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.ink },
  body: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 32, gap: 16 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  h2: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  big: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.5, minHeight: 64 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warn: { fontFamily: fonts.regular, fontSize: fs.small, lineHeight: 20, color: colors.danger },
  how: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: radius.md, backgroundColor: colors.card },
  howNum: { width: 32, height: 32, borderRadius: radius.pill, backgroundColor: okio.violet, alignItems: 'center', justifyContent: 'center' },
  howNumText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  preview: { marginTop: 8, borderRadius: radius.md, padding: 16, backgroundColor: colors.system, gap: 4 },
  previewApp: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 0.4, color: colors.muted },
  previewText: { fontFamily: fonts.medium, fontSize: fs.small, lineHeight: 20, color: colors.ink },
  buildRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.md, backgroundColor: colors.card },
  buildDot: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  reveal: { padding: 24, gap: 6 },
  revealMantra: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  sum: { borderRadius: radius.lg, padding: 20, backgroundColor: colors.card, gap: 2 },
  sumText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 23, color: colors.ink },
  foot: { paddingHorizontal: gutter, paddingBottom: 8, paddingTop: 8 },
});
