import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AffirmationPicker, MantraPicker, OptionRow } from '@/components/goal';
import { Mascot } from '@/components/Mascot';
import { TimePicker } from '@/components/TimePicker';
import { fieldStyle, PrimaryButton, soft, success, tap } from '@/components/ui';
import { AREA_IDS, isUnsafeGoal, kitOf, suggestAffirmations, TOP_AREAS, type AreaId } from '@/data/manifest';
import { LANGS, useT, type Key } from '@/i18n';
import { askPermission } from '@/lib/notifications';
import { DEFAULT_REMINDERS, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, radius, type } from '@/theme';

type Step = 'hello' | 'lang' | 'name' | 'age' | 'why' | 'goal' | 'affirm' | 'mantra' | 'when' | 'time' | 'notif' | 'build' | 'ready';
const STEPS: Step[] = ['hello', 'lang', 'name', 'age', 'why', 'goal', 'affirm', 'mantra', 'when', 'time', 'notif', 'build', 'ready'];
type Why = 'night' | 'future' | 'replay' | 'goal';
type When = 'morning' | 'evening' | 'both';

/**
 * A slow, kind conversation with Okio (Stella-style): Okio "types" each message, a soft haptic marks
 * every message and every choice, one question per screen. Language first, so everything after it is
 * in the person's words. It ends on their page being ready, then the trial paywall.
 */
export default function Onboarding() {
  const t = useT();
  const s = useOkio();
  const seed = s.seed || 'okio';
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const [name, setName] = useState('');
  const [minor, setMinor] = useState<boolean | null>(null);
  const [why, setWhy] = useState<Why | null>(null);
  const [area, setArea] = useState<AreaId | null>(null);
  const [goal, setGoal] = useState('');
  const [more, setMore] = useState(false);
  const [bold, setBold] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [mantra, setMantra] = useState('');
  const [when, setWhen] = useState<When | null>(null);
  const [time, setTime] = useState('21:30');

  const first = name.trim();
  const unsafe = isUnsafeGoal(goal);
  // A goal typed in your own words takes the area that matches why you came (overthinking → calm).
  const goalArea: AreaId = area ?? (why === 'goal' ? 'selflove' : 'calm');

  useEffect(() => {
    if (step === 'affirm' && picked.length === 0) setPicked([suggestAffirmations(goalArea, bold)[0]]);
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const can: Record<Step, boolean> = {
    hello: true,
    lang: true,
    name: !!first,
    age: minor !== null,
    why: !!why,
    goal: goal.trim().length >= 3 && !unsafe,
    affirm: picked.length > 0,
    mantra: mantra.trim().length >= 2,
    when: !!when,
    time: true,
    notif: true,
    build: false,
    ready: true,
  };

  const next = () => {
    soft();
    if (step === 'ready') {
      s.finishOnboarding({
        name: first,
        minor: !!minor,
        futureName: t('note.future', { name: first }),
        mantra: mantra.trim(),
        bold,
        goal: { area: goalArea, text: goal.trim(), affirmations: picked },
        reminders: when === 'evening'
          ? { ...DEFAULT_REMINDERS, morning: { ...DEFAULT_REMINDERS.morning, on: false }, evening: { on: true, time } }
          : { ...DEFAULT_REMINDERS, morning: { on: true, time }, evening: { ...DEFAULT_REMINDERS.evening, on: when === 'both' } },
      });
      s.setJournalTime(when ?? 'evening');
      router.replace({ pathname: '/paywall', params: { from: 'onboarding' } });
      return;
    }
    setI(i + 1);
  };

  // "Making your page" moves on by itself.
  useEffect(() => {
    if (step !== 'build') return;
    const id = setTimeout(() => { success(); setI((x) => x + 1); }, 2800);
    return () => clearTimeout(id);
  }, [step]);

  const progress = Math.min(1, i / (STEPS.length - 2));

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {i > 0 && step !== 'build' && step !== 'ready' ? (
          <View style={styles.top}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => { tap(); setI(i - 1); }} hitSlop={12}><Text style={styles.link}>{t('common.back')}</Text></Pressable>
            <View style={styles.track}><View style={[styles.fill, { width: `${progress * 100}%` }]} /></View>
          </View>
        ) : <View style={{ height: 44 }} />}

        <ScrollView key={step} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {step === 'hello' ? (
            <View style={{ alignItems: 'center', gap: 24, paddingTop: 32 }}>
              <Animated.View entering={FadeIn.duration(900)}><Mascot seed={seed} size={190} mood="happy" color={0.7} bond={0.3} /></Animated.View>
              <Chat lines={[t('ob.hi'), t('ob.hi2'), t('ob.private')]} center />
            </View>
          ) : null}

          {step === 'lang' ? (
            <Ask lines={[t('ob.lang')]} seed={seed}>
              {LANGS.map((l) => (
                <OptionRow key={l.id} label={l.name} on={t.lang === l.id} onPress={() => s.setLang(l.id)} />
              ))}
            </Ask>
          ) : null}

          {step === 'name' ? (
            <Ask lines={[t('ob.name')]} seed={seed}>
              <TextInput value={name} onChangeText={setName} placeholder={t('ob.namePh')} placeholderTextColor={colors.faint} style={[fieldStyle, styles.big]} autoFocus autoCapitalize="words" returnKeyType="next" onSubmitEditing={() => can.name && next()} />
            </Ask>
          ) : null}

          {step === 'age' ? (
            <Ask lines={[t('ob.nice', { name: first }), t('ob.age')]} seed={seed}>
              <OptionRow label={t('ob.adult')} on={minor === false} onPress={() => setMinor(false)} />
              <OptionRow label={t('ob.minor')} on={minor === true} onPress={() => setMinor(true)} />
            </Ask>
          ) : null}

          {step === 'why' ? (
            <Ask lines={[t('ob.why')]} seed={seed}>
              {(['night', 'future', 'replay', 'goal'] as Why[]).map((w) => (
                <OptionRow key={w} label={t(`why.${w}` as Key)} on={why === w} onPress={() => setWhy(w)} />
              ))}
              {why ? <Chat key={why} lines={[t(`whyReply.${why}` as Key)]} /> : null}
            </Ask>
          ) : null}

          {step === 'goal' ? (
            <Ask lines={[t('ob.goal')]} sub={t('newgoal.sub')} seed={seed}>
              <View style={styles.wrap}>
                {(more ? AREA_IDS : TOP_AREAS).map((a) => {
                  const ex = kitOf(a).example;
                  const on = goal === ex;
                  return (
                    <Pressable key={a} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { tap(); setArea(a); setGoal(ex); setPicked([]); }} style={[styles.chip, on && styles.chipOn]}>
                      <Text style={[styles.chipText, on && { color: colors.white }]}>{ex}</Text>
                    </Pressable>
                  );
                })}
                {!more ? (
                  <Pressable accessibilityRole="button" onPress={() => { tap(); setMore(true); }} style={styles.chip}><Text style={styles.chipText}>{t('newgoal.more')}</Text></Pressable>
                ) : null}
              </View>
              <Text style={[type.label, { marginTop: 8 }]}>{t('newgoal.own')}</Text>
              <TextInput
                value={area && goal === kitOf(area).example ? '' : goal}
                onChangeText={(v) => { setGoal(v); setArea(null); setPicked([]); }}
                placeholder={t('newgoal.ownPh')}
                placeholderTextColor={colors.faint}
                style={fieldStyle}
              />
              {unsafe ? <Text style={styles.warn}>{t('newgoal.unsafe')}</Text> : null}
            </Ask>
          ) : null}

          {step === 'affirm' ? (
            <Ask lines={[t('ob.affirm')]} sub={t('newgoal.affirmSub')} seed={seed}>
              <AffirmationPicker area={goalArea} bold={bold} setBold={(b) => { setBold(b); setPicked([suggestAffirmations(goalArea, b)[0]]); }} picked={picked} setPicked={setPicked} />
            </Ask>
          ) : null}

          {step === 'mantra' ? (
            <Ask lines={[t('ob.mantra')]} seed={seed}>
              <MantraPicker area={goalArea} value={mantra} onChange={setMantra} />
            </Ask>
          ) : null}

          {step === 'when' ? (
            <Ask lines={[t('ob.when')]} sub={t('ob.whenSub')} seed={seed}>
              {(['evening', 'morning', 'both'] as When[]).map((w) => (
                <OptionRow key={w} label={t(`choice.${w}` as Key)} sub={t(`choice.${w}Sub` as Key)} on={when === w} onPress={() => { setWhen(w); setTime(w === 'evening' ? '21:30' : '08:30'); }} />
              ))}
            </Ask>
          ) : null}

          {step === 'time' ? (
            <Ask lines={[t('ob.time')]} sub={t('ob.timeSub')} seed={seed}>
              <TimePicker value={time} onChange={setTime} />
            </Ask>
          ) : null}

          {step === 'notif' ? (
            <Ask lines={[t('ob.notif')]} sub={t('ob.notifSub')} seed={seed}>
              <View style={styles.preview}>
                <Text style={styles.previewApp}>OKIO</Text>
                <Text style={styles.previewText} numberOfLines={2}>{mantra}. {t(when === 'morning' ? 'today.morning' : 'today.evening')}.</Text>
              </View>
            </Ask>
          ) : null}

          {step === 'build' ? (
            <View style={{ alignItems: 'center', gap: 24, paddingTop: 80 }}>
              <Breathing><Mascot seed={seed} size={170} mood="calm" color={0.5} bond={0.2} /></Breathing>
              <Animated.Text entering={FadeIn.duration(800)} style={[styles.h2, { textAlign: 'center' }]}>{t('ob.build')}</Animated.Text>
            </View>
          ) : null}

          {step === 'ready' ? (
            <Animated.View entering={FadeInDown.duration(700)} style={{ gap: 20, paddingTop: 16 }}>
              <View style={{ alignItems: 'center' }}><Mascot seed={seed} size={150} mood="happy" color={0.8} bond={0.4} /></View>
              <Text style={[styles.h2, { textAlign: 'center' }]}>{t('ob.ready', { name: first })}</Text>
              <View style={styles.sum}>
                <Sum label={t('ob.sumGoal')} value={goal.trim()} />
                <Sum label={t('ob.sumMantra')} value={mantra.trim()} />
                <Sum label={t('ob.sumWhen')} value={`${t(`choice.${when ?? 'evening'}` as Key)} · ${time}`} />
              </View>
            </Animated.View>
          ) : null}
        </ScrollView>

        {step !== 'build' ? (
          <View style={styles.foot}>
            {step === 'notif' ? (
              <>
                <PrimaryButton label={t('ob.allow')} onPress={async () => { await askPermission(); next(); }} />
                <Pressable onPress={next} hitSlop={8} style={{ alignItems: 'center', paddingTop: 12 }}><Text style={styles.link}>{t('ob.later')}</Text></Pressable>
              </>
            ) : (
              <PrimaryButton label={step === 'hello' ? t('ob.start') : step === 'ready' ? t('ob.begin') : t('common.continue')} disabled={!can[step]} onPress={next} />
            )}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Okio speaking: each message "types" for a moment, then appears with a soft haptic. */
function Chat({ lines, center }: { lines: string[]; center?: boolean }) {
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(true);
  useEffect(() => {
    if (shown >= lines.length) return setTyping(false);
    setTyping(true);
    const id = setTimeout(() => { soft(); setShown((n) => n + 1); }, shown === 0 ? 500 : 900);
    return () => clearTimeout(id);
  }, [shown, lines.length]);
  return (
    <View style={{ gap: 8, alignSelf: center ? 'center' : 'flex-start', alignItems: center ? 'center' : 'flex-start' }}>
      {lines.slice(0, shown).map((l) => (
        <Animated.View key={l} entering={FadeInUp.duration(400)} style={[styles.bubble, center && { alignSelf: 'center' }]}>
          <Text style={[styles.bubbleText, center && { textAlign: 'center' }]}>{l}</Text>
        </Animated.View>
      ))}
      {typing && shown < lines.length ? <Dots /> : null}
    </View>
  );
}

/** One question: Okio (small) with its message, then the answers fade in once it has spoken. */
function Ask({ lines, sub, seed, children }: { lines: string[]; sub?: string; seed: string; children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 500 + (lines.length - 1) * 900 + 300);
    return () => clearTimeout(id);
  }, [lines.length]);
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Mascot seed={seed} size={56} mood="calm" color={0.6} bond={0.2} />
        <View style={{ flex: 1 }}><Chat lines={lines} /></View>
      </View>
      {ready ? (
        <Animated.View entering={FadeInDown.duration(500)} style={{ gap: 10 }}>
          {sub ? <Text style={[type.muted, { marginBottom: 4 }]}>{sub}</Text> : null}
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

function Dots() {
  const o = useSharedValue(0.3);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(1, { duration: 400 }), withTiming(0.3, { duration: 400 })), -1);
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View style={[styles.bubble, st, { flexDirection: 'row', gap: 4, paddingVertical: 16 }]}>
      {[0, 1, 2].map((k) => <View key={k} style={styles.dot} />)}
    </Animated.View>
  );
}

/** Okio breathing slowly while it "makes your page". */
function Breathing({ children }: { children: React.ReactNode }) {
  const sc = useSharedValue(0.94);
  useEffect(() => {
    sc.value = withRepeat(withSequence(withTiming(1.04, { duration: 1400 }), withTiming(0.94, { duration: 1400 })), -1);
  }, [sc]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

function Sum({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={type.label}>{label}</Text>
      <Text style={styles.sumValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: gutter, height: 44 },
  link: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted },
  track: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.ink },
  body: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 32 },
  h2: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  big: { fontSize: fs.heading, height: 64 },
  bubble: { backgroundColor: colors.card, borderRadius: radius.lg, borderBottomLeftRadius: radius.xs, paddingHorizontal: 18, paddingVertical: 14, maxWidth: 320 },
  bubbleText: { fontFamily: fonts.medium, fontSize: fs.body, lineHeight: 24, color: colors.ink },
  dot: { width: 7, height: 7, borderRadius: radius.pill, backgroundColor: colors.faint },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 12 },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  warn: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.danger },
  preview: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 4 },
  previewApp: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 1, color: colors.muted },
  previewText: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.ink },
  sum: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20, gap: 14 },
  sumValue: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  foot: { paddingHorizontal: gutter, paddingBottom: 8, paddingTop: 8 },
});
