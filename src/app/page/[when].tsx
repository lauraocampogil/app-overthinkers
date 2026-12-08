import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton, success, tap } from '@/components/ui';
import { VoiceInput } from '@/components/VoiceInput';
import { goalOfDay } from '@/data/manifest';
import { MOODS, promptsFor, WHEN_LABEL } from '@/data/journal';
import { hhmm, todayIso } from '@/lib/dates';
import { cycleDay, type JournalWhen } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, space, type } from '@/theme';

const MOOD_COLOR = [okio.role.close, okio.role.manifest, colors.card, okio.role.act, okio.role.you];

/** A guided journal page: mood first, then three prompts, one per screen. Type or talk; skip any. */
export default function JournalSession() {
  const { when: raw } = useLocalSearchParams<{ when: string }>();
  const when: JournalWhen = raw === 'morning' ? 'morning' : 'evening';
  const s = useOkio();
  const t = todayIso();
  const goal = goalOfDay(s.goals, cycleDay(s.cycleStart, t));
  const prompts = promptsFor(when, goal?.text);
  const prev = s.entries[t]?.journal?.[when];
  const [i, setI] = useState(-1); // -1 = mood
  const [mood, setMood] = useState<number | undefined>(prev?.mood);
  const [answers, setAnswers] = useState<string[]>(prompts.map((p) => prev?.answers.find((x) => x.q === p.q)?.a ?? ''));
  const total = prompts.length + 1;

  const finish = () => {
    const locked = s.write((x) => ({
      ...x,
      journal: { ...x.journal, [when]: { mood, answers: prompts.map((p, k) => ({ q: p.q, a: answers[k].trim() })).filter((a) => a.a), at: hhmm() } },
    }));
    success();
    if (locked) router.replace('/celebrate');
    else router.back();
  };
  const next = () => {
    tap();
    if (i + 1 >= prompts.length) finish();
    else setI(i + 1);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" disabled={i < 0} onPress={() => setI(i - 1)} hitSlop={12}><Text style={[styles.link, i < 0 && { opacity: 0 }]}>Back</Text></Pressable>
          <View style={styles.track}><View style={[styles.fill, { width: `${((i + 2) / total) * 100}%` }]} /></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} hitSlop={12}><Text style={styles.link}>Close</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={type.label}>{WHEN_LABEL[when]}</Text>
          {i < 0 ? (
            <Animated.View entering={FadeInDown.duration(300)} style={styles.stack}>
              <Text style={styles.h1}>How do you feel right now?</Text>
              <Text style={type.muted}>Naming it is the first step to calming it.</Text>
              <View style={styles.moods}>
                {MOODS.map((label, k) => (
                  <Pressable key={label} accessibilityRole="radio" accessibilityState={{ selected: mood === k + 1 }} onPress={() => { tap(); setMood(k + 1); }} style={[styles.mood, { backgroundColor: MOOD_COLOR[k] }, mood === k + 1 && styles.moodOn]}>
                    <Text style={styles.moodText}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ) : (
            <Animated.View key={i} entering={FadeInDown.duration(300)} style={styles.stack}>
              <Text style={styles.h1}>{prompts[i].q}</Text>
              <Text style={type.muted}>{prompts[i].hint}</Text>
              <VoiceInput value={answers[i]} onChange={(v) => setAnswers(answers.map((a, k) => (k === i ? v : a)))} placeholder={prompts[i].placeholder} />
            </Animated.View>
          )}
        </ScrollView>
        <View style={styles.foot}>
          {i < 0 ? (
            <PrimaryButton label="Continue" onPress={() => { tap(); setI(0); }} />
          ) : (
            <PrimaryButton label={i + 1 >= prompts.length ? 'Close the page' : answers[i].trim() ? 'Next' : 'Skip'} variant={answers[i].trim() || i + 1 >= prompts.length ? 'dark' : 'ghost'} onPress={next} />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: gutter, paddingTop: 20, paddingBottom: 8 },
  track: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill, backgroundColor: colors.ink },
  link: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted },
  body: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 32, gap: space.md },
  stack: { gap: space.lg },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  moods: { gap: 10, marginTop: 8 },
  mood: { height: 60, borderRadius: radius.lg, justifyContent: 'center', paddingHorizontal: 24, borderWidth: 2, borderColor: 'transparent' },
  moodOn: { borderColor: colors.ink },
  moodText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  foot: { paddingHorizontal: gutter, paddingBottom: 12, paddingTop: 8 },
});
