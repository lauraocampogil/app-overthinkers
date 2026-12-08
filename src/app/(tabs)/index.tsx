import { Redirect, router } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GoalCard } from '@/components/goal';
import { ArrowIcon, CheckIcon, ChevronIcon, FlameIcon, PlusIcon, SoundIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { BlobBlock } from '@/components/blob';
import { success, tap } from '@/components/ui';
import { activeGoals, affirmationOfDay, FREE_GOALS, goalOfDay, greeting, moveFor, needsPlan, SLOT_LABEL, SLOT_TIME, SLOTS, type Slot } from '@/data/manifest';
import { addDays, todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { notificationsAllowed } from '@/lib/notifications';
import { cycleDay, daysOnGoal, journalDone, slotDone, slotNow, streak, unloadDone, type JournalWhen } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, motion, okio, radius, type } from '@/theme';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Each ritual keeps its colour everywhere: manifest = lilac, move = sky, close = pink. */
const SLOT_COLOR: Record<Slot, string> = { morning: okio.role.manifest, midday: okio.role.act, evening: okio.role.close };

/**
 * Today, built like the best wellness apps: a light grey canvas, one bold violet block for the mantra
 * with Okio stepping out of it, a week strip, one coloured "minute" card, colourful goal cards.
 */
export default function Today() {
  const s = useOkio();
  const m = useMascot();
  const [showMore, setShowMore] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    void notificationsAllowed().then(setAllowed);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  if (!s.onboarded) return <Redirect href="/onboarding" />;

  const t = todayIso();
  const e = s.entries[t] ?? {};
  const day = cycleDay(s.cycleStart, t);
  const st = streak(s.entries, t);
  const slot = slotNow(now);
  const goals = activeGoals(s.goals);
  const focus = goalOfDay(s.goals, day);
  const affirmation = affirmationOfDay(s.goals, day);
  const move = e.midday?.action ?? moveFor(focus, day);
  const hi = greeting(s.name, day, now.getHours());

  // The day has a clock: the note opens at the morning time, a new one comes tomorrow.
  const noteAt = s.reminders.morning.on ? s.reminders.morning.time : '08:00';
  const [nh, nm] = noteAt.split(':').map(Number);
  const opensIn = nh * 60 + nm - (now.getHours() * 60 + now.getMinutes());
  const noteLocked = opensIn > 0 && s.noteSeen !== t;
  const noteRead = s.noteSeen === t;
  const noteLabel = noteLocked ? `Note opens in ${opensIn >= 60 ? `${Math.floor(opensIn / 60)}h ${opensIn % 60}m` : `${opensIn} min`}` : noteRead ? 'Read today’s note again' : `Note from ${s.futureName || 'future you'}`;

  // The guided page to offer: the one that fits the clock among those still open.
  const pages = (s.journalTime === 'both' ? ['morning', 'evening'] : [s.journalTime]) as JournalWhen[];
  const openPages = pages.filter((w) => !journalDone(e, w));
  const page = openPages.find((w) => (now.getHours() < 15 ? w === 'morning' : w === 'evening')) ?? openPages[0];

  // This week, Monday first.
  const dow = (now.getDay() + 6) % 7;
  const week = WEEK.map((label, i) => {
    const d = addDays(t, i - dow);
    return { label, num: Number(d.slice(8)), today: i === dow, done: !!s.entries[d]?.done };
  });

  const sub: Record<Slot, string> = {
    morning: focus ? `Write “${focus.text}” as if it already happened.` : 'Write today as if it already went well.',
    midday: move,
    evening: 'One good thing, and one sign you got closer.',
  };
  const featured = SLOTS.find((x) => x === slot && !slotDone(e, x, s.method)) ?? SLOTS.find((x) => !slotDone(e, x, s.method));
  const others = SLOTS.filter((x) => x !== featured);

  const openSlot = (x: Slot) => {
    tap();
    router.push({ pathname: '/ritual/[slot]', params: { slot: x } });
  };
  const tickMove = () => {
    const locked = s.write((x) => ({ ...x, midday: { ...x.midday, goalId: focus?.id, action: move, done: true } }));
    if (locked) {
      success();
      router.push('/celebrate');
    } else {
      tap();
      setToast('Move done');
    }
  };
  const newGoal = () => {
    tap();
    if (goals.length >= FREE_GOALS && !isPro(s.plan)) router.push({ pathname: '/paywall', params: { from: 'goals' } });
    else router.push('/goal/new');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Header: avatar, greeting, streak */}
        {/* Header: greeting on the left, Okio standing on its own on the right (nothing behind it). */}
        <View style={styles.header}>
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={type.muted}>{hi.title.split(',')[0]},</Text>
            <Text style={styles.name}>{s.name || 'you'}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Your mantra: ${s.mantra}. Tap to hear it.`} onPress={() => { tap(); Speech.stop(); Speech.speak(s.mantra, { rate: 0.85 }); }}>
            <Mascot seed={m.seed} size={136} mood={m.mood} color={Math.max(0.5, m.color)} bond={m.bond} />
          </Pressable>
        </View>

        {/* The mantra: one bold violet block, Okio stepping out of it. */}
        <Animated.View entering={FadeInDown.duration(motion.enter)}>
          <BlobBlock color={okio.violet} pattern="stars" seed={3} style={styles.hero}>
            <Text style={styles.heroLabel}>Your mantra</Text>
            <Text style={styles.mantra}>{s.mantra || 'One step at a time'}</Text>
            <Pressable accessibilityRole="button" disabled={noteLocked} onPress={() => { tap(); router.push('/note'); }} style={[styles.notePill, noteLocked && { opacity: 0.6 }]}>
              <Text style={styles.notePillText} numberOfLines={1}>{noteLabel}</Text>
              <View style={styles.noteGo}><ArrowIcon size={14} /></View>
            </Pressable>
          </BlobBlock>
        </Animated.View>

        {/* Week strip */}
        <View style={styles.week}>
          {week.map((d) => (
            <View key={d.label} style={[styles.day, d.today && styles.dayToday]}>
              <Text style={[styles.dayLabel, d.today && { color: colors.white }]}>{d.label}</Text>
              <Text style={[styles.dayNum, d.today && { color: colors.white }]}>{d.num}</Text>
              <View style={[styles.dayDot, d.done && { backgroundColor: d.today ? colors.white : colors.ink }]} />
            </View>
          ))}
        </View>

        {allowed === false && SLOTS.some((x) => s.reminders[x].on) ? (
          <Pressable accessibilityRole="button" onPress={() => { tap(); void Linking.openSettings(); }} style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>Reminders are off on this phone</Text>
              <Text style={type.muted}>Turn them on to get your mantra.</Text>
            </View>
            <ChevronIcon />
          </Pressable>
        ) : null}

        {/* For your mind: the core for overthinkers. Empty your head, then the guided page. */}
        <Animated.View entering={FadeInDown.delay(60).duration(motion.enter)} style={{ gap: 12 }}>
          <Text style={styles.section}>For your mind</Text>
          <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/unload'); }}>
            <BlobBlock color={colors.ink} seed={9} style={styles.minute}>
              <View style={styles.chips}>
                <Text style={styles.chip}>2 min</Text>
                {unloadDone(e) ? <Text style={styles.chip}>Done today</Text> : null}
              </View>
              <Text style={[styles.minuteTitle, { color: colors.white }]}>Empty your head</Text>
              <Text style={[styles.minuteSub, { color: colors.white, opacity: 0.75 }]} numberOfLines={2}>Write what's spinning. Okio sorts it: what to do, what to want, what to let go.</Text>
              <View style={styles.minuteFoot}>
                <View style={[styles.blackPill, { backgroundColor: colors.white }]}>
                  <Text style={[styles.blackPillText, { color: colors.ink }]}>{unloadDone(e) ? 'Again' : 'Start'}</Text>
                  <ArrowIcon size={14} color={colors.ink} />
                </View>
              </View>
            </BlobBlock>
          </Pressable>
          {page ? (
            <Pressable accessibilityRole="button" onPress={() => { tap(); router.push({ pathname: '/page/[when]', params: { when: page } }); }} style={styles.row}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.bodyStrong}>{page === 'morning' ? 'Morning page' : 'Evening page'}</Text>
                <Text style={[type.muted, { fontSize: fs.caption }]} numberOfLines={1}>Guided journal · write or talk · 3 min</Text>
              </View>
              <ChevronIcon />
            </Pressable>
          ) : null}
          <Text style={styles.okioLine}>Okio · level {m.level} · {m.worries} {m.worries === 1 ? 'worry' : 'worries'} eaten</Text>
        </Animated.View>

        {/* Your minute: one action */}
        <Animated.View entering={FadeInDown.delay(100).duration(motion.enter)}>
          <Text style={styles.section}>{featured ? 'Your minute' : 'All done today'}</Text>
          {featured ? (
            <Pressable accessibilityRole="button" onPress={() => openSlot(featured)}>
             <BlobBlock color={SLOT_COLOR[featured]} seed={7} style={styles.minute}>
              <View style={styles.chips}>
                <Text style={styles.chip}>{SLOT_TIME[featured]}</Text>
                <Text style={styles.chip}>1 min</Text>
              </View>
              <Text style={styles.minuteTitle}>{SLOT_LABEL[featured]}</Text>
              <Text style={styles.minuteSub} numberOfLines={2}>{sub[featured]}</Text>
              <View style={styles.minuteFoot}>
                {featured === 'midday' ? (
                  <Pressable accessibilityRole="button" onPress={tickMove} style={styles.blackPill}>
                    <Text style={styles.blackPillText}>Done</Text>
                    <CheckIcon size={14} />
                  </Pressable>
                ) : (
                  <View style={styles.blackPill}>
                    <Text style={styles.blackPillText}>Start</Text>
                    <ArrowIcon size={14} />
                  </View>
                )}
              </View>
             </BlobBlock>
            </Pressable>
          ) : (
            <BlobBlock color={okio.role.close} seed={5} style={styles.minute}>
              <Text style={styles.minuteTitle}>Okio is glowing.</Text>
              <Text style={styles.minuteSub}>You did all three. See you tomorrow.</Text>
            </BlobBlock>
          )}
          {others.length ? (
            <Pressable onPress={() => { tap(); setShowMore(!showMore); }} hitSlop={8} style={{ paddingTop: 12, alignItems: 'center' }}>
              <Text style={styles.link}>{showMore ? 'Hide' : 'More for today'}</Text>
            </Pressable>
          ) : null}
          {showMore ? (
            <View style={{ gap: 8, marginTop: 8 }}>
              {others.map((x) => {
                const done = slotDone(e, x, s.method);
                return (
                  <Pressable key={x} accessibilityRole="button" onPress={() => openSlot(x)} style={styles.row}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={type.bodyStrong}>{SLOT_LABEL[x]}</Text>
                      <Text style={[type.muted, { fontSize: fs.caption }]} numberOfLines={1}>{done ? 'Done' : sub[x]}</Text>
                    </View>
                    {done ? <View style={styles.tick}><CheckIcon size={12} /></View> : <ChevronIcon />}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </Animated.View>

        {/* Goals: colourful, always in sight */}
        <View>
          <View style={styles.sectionRow}>
            <Text style={styles.section}>Your goals</Text>
            <Pressable onPress={() => { tap(); router.navigate('/goals'); }} hitSlop={8}><Text style={styles.link}>See all</Text></Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: gutter }} style={{ marginHorizontal: -gutter }}>
            {goals.map((g, i) => (
              <GoalCard key={g.id} goal={g} index={i} days={daysOnGoal(s.entries, g.id)} compact onPress={() => router.push({ pathname: '/goal/[id]', params: { id: g.id } })} />
            ))}
            <Pressable accessibilityRole="button" accessibilityLabel="New goal" onPress={newGoal} style={styles.addGoal}>
              <View style={styles.plus}><PlusIcon color={colors.white} /></View>
              <Text style={type.bodyStrong}>New goal</Text>
            </Pressable>
          </ScrollView>
        </View>

        {needsPlan(focus, day) && focus ? (
          <Pressable accessibilityRole="button" onPress={() => { tap(); router.push({ pathname: '/goal/[id]', params: { id: focus.id, plan: '1' } }); }} style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>Make a backup plan</Text>
              <Text style={type.muted}>One tap. It makes reaching your goal more likely.</Text>
            </View>
            <ChevronIcon />
          </Pressable>
        ) : null}

      </ScrollView>

      {toast ? (
        <Animated.View entering={FadeInDown.duration(motion.quick)} style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { tap(); s.write((x) => ({ ...x, midday: { ...x.midday, done: false } })); setToast(null); }}>
            <Text style={styles.toastUndo}>Undo</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  okioLine: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.muted, textAlign: 'center' },
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: -8 },
  name: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink, marginTop: -8 },
  streak: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.card },
  streakText: { fontFamily: fonts.semibold, fontSize: fs.caption, color: colors.ink },
  hero: { padding: 28, minHeight: 200 },
  heroLabel: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.ink, opacity: 0.6 },
  mantra: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink, marginTop: 8, marginBottom: 24 },
  notePill: { marginTop: 'auto', alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 12, height: 44, paddingLeft: 16, paddingRight: 4, borderRadius: radius.pill, backgroundColor: colors.white, maxWidth: '100%' },
  notePillText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, flexShrink: 1 },
  noteGo: { width: 36, height: 36, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  dayToday: { backgroundColor: colors.ink, borderColor: colors.ink },
  dayLabel: { fontFamily: fonts.medium, fontSize: fs.label, color: colors.muted },
  dayNum: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  dayDot: { width: 5, height: 5, borderRadius: radius.pill, backgroundColor: 'transparent', marginTop: 2 },
  section: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 27, letterSpacing: -0.5, color: colors.ink, marginBottom: 12 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  link: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline' },
  minute: { padding: 24, gap: 8 },
  chips: { flexDirection: 'row', gap: 6 },
  chip: { fontFamily: fonts.semibold, fontSize: fs.caption, color: colors.ink, backgroundColor: colors.card, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, overflow: 'hidden' },
  minuteTitle: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink, marginTop: 4 },
  minuteSub: { fontFamily: fonts.regular, fontSize: fs.small, lineHeight: 22, color: colors.ink, opacity: 0.75 },
  minuteFoot: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 },
  blackPill: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: colors.ink },
  blackPillText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.white },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 16, borderRadius: radius.md, backgroundColor: colors.card },
  tick: { width: 24, height: 24, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink },
  addGoal: { width: 140, minHeight: 176, borderRadius: radius.lg, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 12 },
  plus: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  aff: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: radius.lg, padding: 20, backgroundColor: colors.card },
  affText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 24, color: colors.ink },
  sound: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', left: 20, right: 20, bottom: 104, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 52, borderRadius: radius.pill, backgroundColor: colors.ink },
  toastText: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.white },
  toastUndo: { fontFamily: fonts.semibold, fontSize: fs.small, color: okio.lilac },
});
