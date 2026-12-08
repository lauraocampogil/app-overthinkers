import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CheckIcon, ChevronIcon } from '@/components/icons';
import { Aura } from '@/components/Aura';
import { Jar, OkioBody, Subtitle } from '@/components/scene';
import { soft, success, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { notificationsAllowed } from '@/lib/notifications';
import { journalDone, pageForNow, todayStep, worryStats, type JournalWhen } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, motion, radius, type } from '@/theme';

/**
 * Today is Okio's room: its colour follows the day, Okio stands in the middle and says one thing, and
 * there is one button. Below the room, only what your page produced: today's step and the proof jar.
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
  const w = worryStats(s.worries);
  const greet = hour < 5 ? t('greet.night') : hour < 12 ? t('greet.morning') : hour < 18 ? t('greet.afternoon') : t('greet.evening');
  const says = done ? t('today.okioDone') : t(page === 'morning' ? 'today.okioMorning' : 'today.okioEvening', { name: s.name });
  const holding = w.waiting ? (w.waiting === 1 ? t('today.okioHolding1') : t('today.okioHolding', { n: w.waiting })) : undefined;

  const openPage = () => {
    soft();
    router.push({ pathname: '/page/[when]', params: { when: page } });
  };
  const tickStep = () => {
    if (!step) return;
    success();
    s.write((x) => ({ ...x, journal: { ...x.journal, morning: { ...x.journal?.morning, step: { ...step, done: !step.done } } } }));
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <Aura seed={m.seed} bloom={Math.max(0.6, m.color)} style={styles.room}>
          <SafeAreaView edges={['top']} style={{ gap: 4, paddingHorizontal: gutter, paddingTop: 8 }}>
            <Text style={styles.greet}>{greet}</Text>
            <Text style={styles.name} numberOfLines={1}>{s.name}</Text>
          </SafeAreaView>
          <Animated.View entering={FadeIn.duration(motion.enter)} style={styles.okio}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('note.from', { name: s.futureName || t('note.future', { name: s.name }) })} onPress={() => { tap(); router.push('/note'); }}>
              <OkioBody seed={m.seed} size={180} mood={m.mood} color={Math.max(0.55, m.color)} bond={m.bond} />
            </Pressable>
            <Subtitle text={says} sub={holding} />
          </Animated.View>
          <View style={{ paddingHorizontal: gutter, paddingBottom: 28 }}>
            {done ? (
              <Pressable onPress={openPage} hitSlop={8} style={{ alignSelf: 'center' }}><Text style={styles.again}>{t('today.again')}</Text></Pressable>
            ) : (
              <Pressable accessibilityRole="button" onPress={openPage} style={({ pressed }) => [styles.talk, pressed && { transform: [{ scale: 0.98 }] }]}>
                <Text style={styles.talkText}>{t('today.talk')}</Text>
                <Text style={styles.talkSub}>{t('today.min')}</Text>
              </Pressable>
            )}
          </View>
        </Aura>

        <View style={styles.below}>
          {step ? (
            <Animated.View entering={FadeInDown.delay(200).duration(motion.enter)}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!step.done }} onPress={tickStep} style={styles.row}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={type.label}>{t('today.step')}{step.when ? ` · ${t(step.when as never)}` : ''}</Text>
                  <Text style={[styles.stepText, step.done && { textDecorationLine: 'line-through', color: colors.muted }]}>{step.text}</Text>
                </View>
                <View style={[styles.check, step.done && styles.checkOn]}>{step.done ? <CheckIcon size={13} color={colors.white} /> : null}</View>
              </Pressable>
            </Animated.View>
          ) : null}

          {w.checked > 0 ? (
            <Animated.View entering={FadeInDown.delay(300).duration(motion.enter)}>
              <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/journal'); }} style={styles.row}>
                <Jar n={w.didnt} size={44} />
                <Text style={[styles.stepText, { flex: 1 }]}>{t('today.proof', { didnt: w.didnt, checked: w.checked })}</Text>
                <ChevronIcon />
              </Pressable>
            </Animated.View>
          ) : null}

          {s.mantra ? <Text style={styles.mantra}>“{s.mantra}”</Text> : null}

          {allowed === false && Object.values(s.reminders).some((r) => r.on) ? (
            <Pressable accessibilityRole="button" onPress={() => { tap(); void Linking.openSettings(); }} style={styles.offRow}>
              <Text style={[type.muted, { flex: 1 }]}>{t('today.remindersOff')}</Text>
              <ChevronIcon />
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  room: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  greet: { fontFamily: fonts.regular, fontSize: fs.body, color: colors.ink, opacity: 0.7 },
  name: { fontFamily: fonts.semibold, fontSize: fs.display, lineHeight: 40, letterSpacing: -1.2, color: colors.ink },
  okio: { alignItems: 'center', gap: 12, paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 24 },
  talk: { backgroundColor: colors.ink, borderRadius: radius.pill, height: 64, alignItems: 'center', justifyContent: 'center' },
  talkText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.white },
  talkSub: { fontFamily: fonts.regular, fontSize: fs.label, color: colors.white, opacity: 0.6 },
  again: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline' },
  below: { paddingHorizontal: gutter, paddingTop: 24, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: radius.lg, padding: 18 },
  stepText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 22, color: colors.ink },
  check: { width: 28, height: 28, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  mantra: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.muted, textAlign: 'center', marginTop: 12 },
  offRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
