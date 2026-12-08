import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlobBlock } from '@/components/blob';
import { ArrowIcon, CheckIcon, ChevronIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { soft, success, tap } from '@/components/ui';
import { lineOfDay } from '@/data/manifest';
import { useT } from '@/i18n';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { notificationsAllowed } from '@/lib/notifications';
import { cycleDay, journalDone, pageForNow, todayStep, worryStats, type JournalWhen } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, motion, okio, radius, type } from '@/theme';

/**
 * Today, on purpose almost empty (Hick's law, and calm): Okio, your name, your mantra, and one big
 * button for your page. Below it only what this page produced: today's step, and the proof that most
 * worries don't happen.
 */
export default function Today() {
  const t = useT();
  const s = useOkio();
  const m = useMascot();
  const [now, setNow] = useState(new Date());
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    void notificationsAllowed().then(setAllowed);
    return () => clearInterval(id);
  }, []);
  if (!s.onboarded) return <Redirect href="/onboarding" />;

  const today = todayIso();
  const e = s.entries[today] ?? {};
  const hour = now.getHours();
  const pages: JournalWhen[] = s.journalTime === 'both' ? ['morning', 'evening'] : [s.journalTime];
  const fits = pageForNow(hour);
  const page: JournalWhen = pages.includes(fits) ? fits : pages[0];
  const done = journalDone(e, page);
  const step = todayStep(e);
  const stats = worryStats(s.worries);
  const waiting = stats.waiting;
  const greet = hour < 5 ? t('greet.night') : hour < 12 ? t('greet.morning') : hour < 18 ? t('greet.afternoon') : t('greet.evening');

  const openPage = () => {
    soft();
    router.push({ pathname: '/page/[when]', params: { when: page } });
  };
  // Tapping Okio opens today's note from your future self.
  const openNote = () => {
    tap();
    router.push('/note');
  };
  const tickStep = () => {
    if (!step) return;
    success();
    s.write((x) => ({ ...x, journal: { ...x.journal, morning: { ...x.journal?.morning, step: { ...step, done: !step.done } } } }));
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeIn.duration(motion.enter)} style={{ gap: 2 }}>
          <Text style={styles.greet}>{greet}</Text>
          <Text style={styles.name} numberOfLines={1}>{s.name}</Text>
        </Animated.View>

        {/* Okio talks to you: everything starts from a conversation with it. */}
        <Animated.View entering={FadeInDown.delay(150).duration(motion.enter)} style={styles.okioRow}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('note.from', { name: s.futureName || t('note.future', { name: s.name }) })} onPress={openNote}>
            <Mascot seed={m.seed} size={120} mood={m.mood} color={Math.max(0.5, m.color)} bond={m.bond} />
          </Pressable>
          <View style={styles.speech}>
            <Text style={styles.speechText}>
              {done ? t('today.okioDone') : t(page === 'morning' ? 'today.okioMorning' : 'today.okioEvening', { name: s.name })}
            </Text>
            {waiting ? <Text style={styles.speechSub}>{waiting === 1 ? t('today.okioHolding1') : t('today.okioHolding', { n: waiting })}</Text> : null}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(motion.enter)}>
          {done ? (
            <Pressable onPress={openPage} hitSlop={8} style={{ alignSelf: 'center' }}><Text style={styles.again}>{t('today.again')}</Text></Pressable>
          ) : (
            <Pressable accessibilityRole="button" onPress={openPage} style={({ pressed }) => [styles.talk, pressed && { transform: [{ scale: 0.98 }] }]}>
              <Text style={styles.talkText}>{t('today.talk')}</Text>
              <Text style={styles.talkSub}>{t('today.min')}</Text>
            </Pressable>
          )}
        </Animated.View>

        {s.mantra ? <Text style={styles.mantra}>“{s.mantra}”</Text> : null}

        {step ? (
          <Animated.View entering={FadeInDown.delay(350).duration(motion.enter)}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!step.done }} onPress={tickStep} style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.label}>{t('today.step')}{step.when ? ` · ${t(step.when as never)}` : ''}</Text>
                <Text style={[styles.stepText, step.done && { textDecorationLine: 'line-through', color: colors.muted }]}>{step.text}</Text>
              </View>
              <View style={[styles.check, step.done && styles.checkOn]}>{step.done ? <CheckIcon size={13} color={colors.white} /> : null}</View>
            </Pressable>
          </Animated.View>
        ) : null}

        {stats.checked > 0 ? (
          <Animated.Text entering={FadeIn.delay(450).duration(motion.enter)} style={styles.proof}>
            {t('today.proof', { didnt: stats.didnt, checked: stats.checked })}
          </Animated.Text>
        ) : null}

        {allowed === false && Object.values(s.reminders).some((r) => r.on) ? (
          <Pressable accessibilityRole="button" onPress={() => { tap(); void Linking.openSettings(); }} style={styles.offRow}>
            <Text style={[type.muted, { flex: 1 }]}>{t('today.remindersOff')}</Text>
            <ChevronIcon />
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 140, gap: 28 },
  okioRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  speech: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, borderBottomLeftRadius: radius.xs, padding: 18, gap: 6, marginBottom: 24 },
  speechText: { fontFamily: fonts.medium, fontSize: fs.body, lineHeight: 24, color: colors.ink },
  speechSub: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted },
  talk: { backgroundColor: colors.ink, borderRadius: radius.pill, height: 64, alignItems: 'center', justifyContent: 'center' },
  talkText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.white },
  talkSub: { fontFamily: fonts.regular, fontSize: fs.label, color: colors.white, opacity: 0.6 },
  greet: { fontFamily: fonts.regular, fontSize: fs.body, color: colors.muted },
  name: { fontFamily: fonts.semibold, fontSize: fs.display, lineHeight: 40, letterSpacing: -1.2, color: colors.ink },
  line: { fontFamily: fonts.regular, fontSize: fs.small, color: colors.muted, marginTop: 4 },
  mantra: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.muted, textAlign: 'center' },
  pageCard: { borderRadius: radius.lg, padding: 28, gap: 10, minHeight: 260 },
  pageTitle: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink, marginTop: 4 },
  pageSub: { fontFamily: fonts.regular, fontSize: fs.body, lineHeight: 24, color: colors.ink, opacity: 0.75, maxWidth: 280 },
  startBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 'auto', backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: 24, height: 52 },
  startText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.white },
  doneCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 28, gap: 8 },
  doneTick: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  doneTitle: { fontFamily: fonts.semibold, fontSize: fs.heading, color: colors.ink },
  again: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline', marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.card, borderRadius: radius.lg, padding: 20 },
  stepText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 22, color: colors.ink },
  check: { width: 28, height: 28, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  proof: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted, textAlign: 'center' },
  offRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
