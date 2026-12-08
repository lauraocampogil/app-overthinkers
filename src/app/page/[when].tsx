import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, FadeOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Composer } from '@/components/chat';
import { BlurView } from 'expo-blur';

import { Aura } from '@/components/Aura';
import { Cloud, DestIcon, FlyingPebble, Jar, OkioBody, Slip, Stamp, Stars, Subtitle } from '@/components/scene';
import { okioQuiet, okioSays, play, useAmbient } from '@/lib/sound';
import { PrimaryButton, soft, success, tap } from '@/components/ui';
import { FEELINGS } from '@/data/feelings';
import { goalOfDay, moveFor } from '@/data/manifest';
import { useT, type Key } from '@/i18n';
import { addDays, hhmm, parse, todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay, dueWorries, starCount, worryStats, type JournalWhen, type Thought, type ThoughtKind } from '@/lib/ritual';
import { guessKind } from '@/lib/think';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, glass, gutter, okio, radius } from '@/theme';

type Step = 'feel' | 'dump' | 'sort' | 'step' | 'when' | 'manifest' | 'check' | 'tomorrow' | 'good' | 'breathe' | 'close';
const WHENS: Key[] = ['when.morning', 'when.lunch', 'when.afternoon', 'when.evening'];
const KIND_COLOR: Record<ThoughtKind, string> = { let: okio.pink, act: okio.sky, want: okio.lilac };
const HAPPY = ['calm', 'hopeful', 'happy', 'okay'];

/**
 * Your page, in Okio's room. Okio stands in the middle and says one thing at a time; you answer by
 * touching things. Thoughts become clouds that Okio sorts into its pocket (worries it keeps), today's
 * card (your step) or your goals (wishes); you picture a goal done and it becomes a star. At night Okio
 * pulls the kept worries out of its pocket: the ones that didn't happen get a stamp and go into the
 * proof jar; tomorrow's things become paper slips Okio holds. Okio breathes with you to close.
 */
export default function PageScene() {
  const t = useT();
  const { when: raw } = useLocalSearchParams<{ when: string }>();
  const when: JournalWhen = raw === 'morning' ? 'morning' : 'evening';
  const s = useOkio();
  const m = useMascot();
  const today = todayIso();
  const day = cycleDay(s.cycleStart, today);
  const goal = goalOfDay(s.goals, day);
  const due = useMemo(() => dueWorries(s.worries, today), []); // eslint-disable-line react-hooks/exhaustive-deps
  useAmbient(true);

  const [step, setStep] = useState<Step>('feel');
  const [line, setLine] = useState<string | null>(null);
  const [feeling, setFeeling] = useState<string>();
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [at, setAt] = useState(0);
  const [stepText, setStepText] = useState<string>();
  const [own, setOwn] = useState('');
  const [whenKey, setWhenKey] = useState<string>();
  const [manifest, setManifest] = useState('');
  const [checkAt, setCheckAt] = useState(0);
  const [stamped, setStamped] = useState(false);
  const [jar, setJar] = useState(worryStats(s.worries).didnt);
  const [slips, setSlips] = useState<string[]>([]);
  const [good, setGood] = useState('');
  const [stars, setStars] = useState(0);
  const [gulp, setGulp] = useState(0);
  const [breaths, setBreaths] = useState(0);
  const [locked, setLocked] = useState(false);
  const [level, setLevel] = useState(0);
  const [flying, setFlying] = useState<{ x: number; y: number } | null>(null);
  const [pebble, setPebble] = useState(0);
  const [stageH, setStageH] = useState(400);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  /** Okio says something for a moment, then the scene moves on. */
  const react = (text: string, next: () => void, ms = 2200) => {
    soft();
    setLine(text);
    later(ms, () => {
      setLine(null);
      next();
    });
  };
  const go = (next: Step) => {
    soft();
    setStep(next);
  };

  const afterFeel = () => go(when === 'morning' ? 'dump' : due.length ? 'check' : 'tomorrow');
  const afterSort = (list: Thought[]) => {
    const lets = list.filter((x) => x.kind === 'let').map((x) => x.text);
    const wants = list.filter((x) => x.kind === 'want').map((x) => x.text);
    if (lets.length) useOkio.getState().keepWorries(lets);
    if (wants.length) useOkio.getState().addWishes(wants);
    if (!lets.length) return go('step');
    const dayName = parse(addDays(today, 3)).toLocaleDateString(t.locale, { weekday: 'long' });
    react(lets.length === 1 ? t('chat.kept1', { day: dayName }) : t('chat.kept', { n: lets.length, day: dayName }), () => go('step'), 3200);
  };
  const afterStep = () => go(goal ? 'manifest' : 'breathe');

  const finish = () => {
    const page = {
      feeling,
      thoughts: thoughts.length ? thoughts : undefined,
      step: when === 'morning' && stepText ? { text: stepText, when: whenKey } : undefined,
      manifest: manifest.trim() ? { goalId: goal?.id, text: manifest.trim() } : undefined,
      tomorrow: slips.length ? slips.join('\n') : undefined,
      good: good.trim() || undefined,
      at: hhmm(),
    };
    const l = useOkio.getState().write((x) => ({ ...x, journal: { ...x.journal, [when]: { ...x.journal?.[when], ...page } } }));
    setLocked(l);
    success();
    go('close');
  };

  // Breathing: Okio grows for 4 s, shrinks for 6 s; three times, then the page closes.
  useEffect(() => {
    if (step !== 'breathe') return;
    setBreaths(0);
    const id = setInterval(() => setBreaths((n) => n + 1), 10000);
    return () => clearInterval(id);
  }, [step]);
  useEffect(() => {
    if (step === 'breathe' && breaths >= 3) finish();
  }, [breaths]); // eslint-disable-line react-hooks/exhaustive-deps

  const guess = thoughts[at] ? guessKind(thoughts[at].text) : 'let';
  const sortOne = (k: ThoughtKind) => {
    if (flying) return;
    tap();
    // The cloud flies down to the tile you chose; a worry goes into Okio's pocket with a soft "pop".
    const idx = ['let', 'act', 'want'].indexOf(k);
    setFlying({ x: (idx - 1) * 118, y: stageH * 0.55 });
    later(520, () => {
      if (k === 'let') {
        setGulp((g) => g + 1);
        play('pop');
      }
      setFlying(null);
      const list = thoughts.map((x, i) => (i === at ? { ...x, kind: k } : x));
      setThoughts(list);
      if (at + 1 < list.length) setAt(at + 1);
      else afterSort(list);
    });
  };

  const answerWorry = (o: 'no' | 'better' | 'yes') => {
    const w = due[checkAt];
    useOkio.getState().answerWorry(w.id, o);
    if (o !== 'yes') {
      success();
      play('stamp');
      setStamped(true);
      later(450, () => setPebble((n) => n + 1));
      later(1250, () => setJar((n) => n + 1));
    } else soft();
    later(o === 'yes' ? 300 : 1500, () => {
      setStamped(false);
      react(t(`okio.check.${o}` as Key), () => {
        if (checkAt + 1 < due.length) setCheckAt(checkAt + 1);
        else go('tomorrow');
      }, 2000);
    });
  };

  const acts = thoughts.filter((x) => x.kind === 'act').map((x) => x.text);
  const options = [...new Set(acts.length ? acts : [moveFor(goal, day)])].slice(0, 4);
  // What Okio says on each step (unless it is reacting to something).
  const say: Record<Step, [string, string?]> = {
    feel: [t(when === 'morning' ? 'chat.hiMorning' : 'chat.hiEvening', { name: s.name })],
    dump: [t('scene.dump'), t('page.dumpTip')],
    sort: [t(`guess.${guess}` as Key), t('guess.tap')],
    step: [acts.length ? t('chat.stepPick') : t('chat.stepNone')],
    when: [t('chat.when')],
    manifest: [t('scene.manifest'), goal?.text],
    check: [t('scene.pull', { date: due[checkAt] ? parse(due[checkAt].keptOn).toLocaleDateString(t.locale, { weekday: 'long' }) : '' })],
    tomorrow: [t('chat.tomorrow')],
    good: [t('chat.good')],
    breathe: [t('scene.breathe'), s.mantra ? `“${s.mantra}”` : undefined],
    close: [t(when === 'morning' ? 'chat.closeMorning' : 'chat.closeEvening')],
  };
  const spoken = line ?? say[step][0];
  useEffect(() => {
    void okioSays(spoken);
  }, [spoken]);
  useEffect(() => () => { void okioQuiet(); }, []);
  const mood = step === 'close' || stamped || (feeling && HAPPY.includes(feeling)) ? 'happy' : feeling === 'tired' ? 'tired' : 'calm';

  return (
    <Aura seed={m.seed} bloom={Math.max(0.6, m.color)} level={step === 'breathe' ? 0.4 : level} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.top}>
            <Text style={styles.label}>{t(when === 'morning' ? 'page.morning' : 'page.evening')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}><Text style={styles.close}>{t('common.close')}</Text></Pressable>
          </View>

          {/* The room: what floats around Okio, Okio, and what it says. */}
          <View style={styles.stage} onLayout={(e) => setStageH(e.nativeEvent.layout.height)}>
            <View style={styles.float} pointerEvents="none">
              {step === 'dump' ? thoughts.map((x, i) => <Cloud key={`${i}${x.text}`} text={x.text} i={i} />) : null}
              {step === 'sort' && thoughts[at] ? <Cloud key={`a${at}`} text={thoughts[at].text} i={0} active fly={flying} /> : null}
              {step === 'sort' ? <Text style={styles.left}>{t('page.sortCount', { i: at + 1, n: thoughts.length })}</Text> : null}
              {step === 'tomorrow' ? <View style={styles.slips}>{slips.map((x, i) => <Slip key={`${i}${x}`} text={x} i={i} />)}</View> : null}
              {stars > 0 && (step === 'breathe' || step === 'close' || line) ? (
                <Animated.View entering={FadeIn.duration(600)}><Stars n={stars + starCount(s.entries)} width={300} height={90} /></Animated.View>
              ) : null}
              {step === 'check' ? (
                <View style={styles.jarRow}><Jar n={jar} size={64} /><Text style={styles.jarText}>{t('scene.jar', { n: jar })}</Text></View>
              ) : null}
            </View>
            {pebble ? <View key={pebble} style={styles.pebbleStart}><FlyingPebble dx={-90} dy={-(stageH - 120)} color={okio.pink} /></View> : null}
            <OkioBody seed={m.seed} size={step === 'breathe' ? 210 : 170} mood={mood} color={Math.max(0.55, m.color)} bond={m.bond} breathing={step === 'breathe'} eat={gulp} />
            <View style={styles.subtitle}>
              {line ? <Subtitle text={line} /> : <Subtitle text={say[step][0]} sub={say[step][1]} />}
              {step === 'breathe' ? <Text style={styles.count}>{t('scene.breathCount', { n: Math.min(3, breaths + 1) })}</Text> : null}
            </View>
          </View>

          {/* What you can touch. */}
          {!line ? (
            <Animated.View key={`${step}${at}${checkAt}`} entering={FadeInUp.duration(400)} exiting={FadeOut.duration(150)} style={styles.sheet}>
              <BlurView intensity={glass.blur} tint="light" style={StyleSheet.absoluteFill} />
              <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {step === 'feel' ? (
                  <View style={styles.wrap}>
                    {FEELINGS.map((f) => (
                      <Pressable key={f.id} accessibilityRole="button" onPress={() => { tap(); setFeeling(f.id); react(t(`okio.feel.${f.id}` as Key), afterFeel); }} style={({ pressed }) => [styles.pebble, { backgroundColor: f.color }, pressed && { transform: [{ scale: 0.95 }] }]}>
                        <Text style={styles.pebbleText}>{t(f.key)}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {step === 'dump' ? (
                  <>
                    <Composer onLevel={setLevel} onSend={(v) => { soft(); setThoughts((x) => [...x, { text: v }]); }} placeholder={t('page.dumpPh').split('\n')[0]} />
                    <PrimaryButton
                      variant={thoughts.length ? 'dark' : 'ghost'}
                      label={thoughts.length ? t('chip.thatsAll') : t('chip.nothing')}
                      onPress={() => {
                        if (!thoughts.length) return go('step');
                        setAt(0);
                        go('sort');
                      }}
                    />
                  </>
                ) : null}

                {step === 'sort' ? (
                  <View style={styles.dests}>
                    {(['let', 'act', 'want'] as ThoughtKind[]).map((k) => (
                      <Pressable key={k} accessibilityRole="button" onPress={() => sortOne(k)} style={({ pressed }) => [styles.dest, { backgroundColor: KIND_COLOR[k] }, k === guess && styles.destGuess, pressed && { transform: [{ scale: 0.96 }] }]}>
                        <DestIcon kind={k} />
                        <Text style={styles.destText}>{t(`dest.${k}` as Key)}</Text>
                        {k === guess ? <Text style={styles.destTag}>{t('guess.okio')}</Text> : null}
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {step === 'step' ? (
                  <>
                    {options.map((o) => <Choice key={o} label={o} on={stepText === o} onPress={() => { setStepText(o); setOwn(''); }} />)}
                    <TextInput value={own} onChangeText={(v) => { setOwn(v); setStepText(v.trim() || undefined); }} placeholder={t('page.stepOwnPh')} placeholderTextColor={colors.faint} style={styles.input} />
                    <PrimaryButton label={t('common.continue')} disabled={!stepText} onPress={() => go('when')} />
                  </>
                ) : null}

                {step === 'when' ? (
                  <>
                    <View style={styles.today}><DestIcon kind="act" size={22} /><Text style={styles.todayText}>{stepText}</Text></View>
                    <View style={styles.wrap}>
                      {WHENS.map((k) => <Choice key={k} small label={t(k)} on={whenKey === k} onPress={() => { setWhenKey(k); react(t('chat.stepSet'), afterStep, 1800); }} />)}
                    </View>
                  </>
                ) : null}

                {step === 'manifest' && goal ? (
                  <>
                    {goal.affirmations[0] ? <Text style={styles.aff}>“{goal.affirmations[0]}”</Text> : null}
                    <TextInput value={manifest} onChangeText={setManifest} placeholder={t('scene.manifestPh')} placeholderTextColor={colors.faint} style={[styles.input, { minHeight: 88, textAlignVertical: 'top' }]} multiline />
                    <PrimaryButton
                      variant={manifest.trim() ? 'dark' : 'ghost'}
                      label={manifest.trim() ? t('scene.makeStar') : t('common.skip')}
                      onPress={() => {
                        if (!manifest.trim()) return go('breathe');
                        success();
                        play('chime');
                        setStars((n) => n + 1);
                        react(t('scene.starManifest'), () => go('breathe'), 2400);
                      }}
                    />
                  </>
                ) : null}

                {step === 'check' && due[checkAt] ? (
                  <>
                    <View style={styles.worryCard}>
                      <Text style={styles.worryText}>{due[checkAt].text}</Text>
                      {stamped ? <Stamp label={t('scene.stamp')} /> : null}
                    </View>
                    {!stamped ? (
                      <View style={{ gap: 8 }}>
                        {(['no', 'better', 'yes'] as const).map((o) => <Choice key={o} label={t(`check.${o}`)} on={false} onPress={() => answerWorry(o)} />)}
                      </View>
                    ) : null}
                  </>
                ) : null}

                {step === 'tomorrow' ? (
                  <>
                    <Composer onLevel={setLevel} onSend={(v) => { soft(); setSlips((x) => [...x, v]); }} placeholder={t('page.tomorrowPh').split('\n')[0]} />
                    <PrimaryButton
                      variant={slips.length ? 'dark' : 'ghost'}
                      label={slips.length ? t('chip.thatsAll') : t('chip.nothing')}
                      onPress={() => {
                        if (!slips.length) return go('good');
                        react(slips.length === 1 ? t('chat.tomorrowDone1') : t('chat.tomorrowDone', { n: slips.length }), () => go('good'), 2600);
                      }}
                    />
                  </>
                ) : null}

                {step === 'good' ? (
                  <>
                    <TextInput value={good} onChangeText={setGood} placeholder={t('page.goodPh')} placeholderTextColor={colors.faint} style={styles.input} />
                    <PrimaryButton
                      variant={good.trim() ? 'dark' : 'ghost'}
                      label={good.trim() ? t('scene.makeStar') : t('common.skip')}
                      onPress={() => {
                        if (!good.trim()) return go('breathe');
                        success();
                        play('chime');
                        setStars((n) => n + 1);
                        react(t('scene.star'), () => go('breathe'), 2000);
                      }}
                    />
                  </>
                ) : null}

                {step === 'breathe' ? <PrimaryButton variant="ghost" label={t('common.skip')} onPress={finish} /> : null}
                {step === 'close' ? <PrimaryButton label={t('cel.back')} onPress={() => (locked ? router.replace('/celebrate') : router.back())} /> : null}
              </ScrollView>
            </Animated.View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Aura>
  );
}

function Choice({ label, on, onPress, small }: { label: string; on: boolean; onPress: () => void; small?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [styles.choice, small && styles.choiceSmall, on && styles.choiceOn, pressed && { transform: [{ scale: 0.98 }] }]}>
      <Text style={[styles.choiceText, on && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: gutter, paddingTop: 8 },
  label: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.ink, opacity: 0.6 },
  close: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.ink, opacity: 0.7 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: gutter, paddingBottom: 16, gap: 12 },
  float: { position: 'absolute', top: 12, left: gutter, right: gutter, alignItems: 'center', gap: 10, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  left: { width: '100%', textAlign: 'center', fontFamily: fonts.medium, fontSize: fs.caption, color: colors.ink, opacity: 0.6 },
  slips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  jarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  jarText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  subtitle: { minHeight: 90, justifyContent: 'center', alignItems: 'center', gap: 6 },
  count: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.ink, opacity: 0.6 },
  pebbleStart: { position: 'absolute', bottom: 10, left: '50%' },
  sheet: { overflow: 'hidden', backgroundColor: glass.sheet, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingHorizontal: gutter, paddingTop: 20, paddingBottom: 12, maxHeight: '52%' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  pebble: { paddingHorizontal: 20, height: 52, borderRadius: radius.pill, justifyContent: 'center' },
  pebbleText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  dests: { flexDirection: 'row', gap: 8 },
  dest: { flex: 1, borderRadius: radius.lg, paddingVertical: 18, paddingHorizontal: 8, alignItems: 'center', gap: 8, borderWidth: 2, borderColor: 'transparent' },
  destGuess: { borderColor: colors.ink },
  destText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textAlign: 'center' },
  destTag: { fontFamily: fonts.semibold, fontSize: fs.label, color: colors.white, backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  choice: { backgroundColor: glass.card, borderRadius: radius.lg, paddingHorizontal: 20, paddingVertical: 16 },
  choiceSmall: { paddingVertical: 12, borderRadius: radius.pill },
  choiceOn: { backgroundColor: colors.ink },
  choiceText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 22, color: colors.ink },
  input: { backgroundColor: glass.card, borderRadius: radius.lg, paddingHorizontal: 20, paddingVertical: 16, fontFamily: fonts.regular, fontSize: fs.body, color: colors.ink },
  today: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: okio.sky, borderRadius: radius.lg, padding: 18 },
  todayText: { flex: 1, fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  aff: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 23, color: colors.ink, textAlign: 'center', paddingHorizontal: 8 },
  worryCard: { backgroundColor: glass.card, borderRadius: radius.lg, padding: 24, minHeight: 90, justifyContent: 'center' },
  worryText: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 28, color: colors.ink },
});
