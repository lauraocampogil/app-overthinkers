import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import * as Speech from 'expo-speech';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Board } from '@/components/arc';
import { GoalCard, OkioGradient } from '@/components/goal';
import { CheckIcon, ChevronIcon, FlameIcon, PlusIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { Ambient, success, tap } from '@/components/ui';
import { activeGoals, affirmationOfDay, CYCLE_DAYS, FREE_GOALS, goalOfDay, greeting, moveFor, needsPlan, SLOT_LABEL, SLOT_TIME, SLOTS, type Slot } from '@/data/manifest';
import { notificationsAllowed } from '@/lib/notifications';
import { addDays, todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay, daysOnGoal, slotDone, slotNow, streak } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, motion, okio, onGradient, radius, type } from '@/theme';

export default function Today() {
  const s = useOkio();
  const m = useMascot();
  const [showMore, setShowMore] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());
  const [allowed, setAllowed] = useState<boolean | null>(null);
  // The day has a clock: the note opens at the morning time, a new one comes tomorrow.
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
  const doneIdx = new Set<number>();
  for (let i = 0; i < CYCLE_DAYS; i++) if (s.entries[addDays(s.cycleStart, i)]?.done && addDays(s.cycleStart, i) !== t) doneIdx.add(i);
  const date = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const hi = greeting(s.name, day, now.getHours());
  const noteAt = s.reminders.morning.on ? s.reminders.morning.time : '08:00';
  const [nh, nm] = noteAt.split(':').map(Number);
  const opensIn = nh * 60 + nm - (now.getHours() * 60 + now.getMinutes());
  const noteLocked = opensIn > 0 && s.noteSeen !== t;
  const noteRead = s.noteSeen === t;
  const noteLabel = noteLocked
    ? `Your note opens in ${opensIn >= 60 ? `${Math.floor(opensIn / 60)}h ${opensIn % 60}m` : `${opensIn} min`}`
    : noteRead
      ? `Read again · a new one tomorrow at ${noteAt}`
      : `${s.futureName || 'Future you'} left you a note`;

  const sub: Record<Slot, string> = {
    morning: slotDone(e, 'morning', s.method) ? 'Done. It already feels a bit more real.' : focus ? `Write “${focus.text}” as if it already happened.` : 'Write today as if it already went well.',
    midday: move,
    evening: slotDone(e, 'evening', s.method) ? 'Done. Sleep well.' : 'One good thing, and one sign you got closer.',
  };
  // One ritual is enough: put the one that fits the time of day first, the rest underneath.
  const featured = SLOTS.find((x) => x === slot && !slotDone(e, x, s.method)) ?? SLOTS.find((x) => !slotDone(e, x, s.method));
  const others = SLOTS.filter((x) => x !== featured);

  const openSlot = (slot: Slot) => {
    tap();
    router.push({ pathname: '/ritual/[slot]', params: { slot } });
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
      <Ambient />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={type.overline}>{date}</Text>
            <Text style={styles.h1}>{hi.title}</Text>
            <Text style={[type.muted, { marginTop: 2 }]}>{hi.line}</Text>
          </View>
          <View style={styles.streak} accessibilityLabel={`${st} days in a row`}>
            <FlameIcon size={16} color={okio.violet} />
            <Text style={styles.streakText}>{st}</Text>
          </View>
        </View>

        {/* Mantra: the first thing you see, every time. */}
        <Animated.View entering={FadeInDown.duration(motion.enter)}>
        <OkioGradient style={styles.hero}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Your mantra: ${s.mantra}. Tap to hear it.`}
            onPress={() => { tap(); Speech.stop(); Speech.speak(s.mantra, { rate: 0.85 }); }}
            style={styles.heroTop}
          >
            <Mascot seed={m.seed} size={96} mood={m.mood} color={m.color} bond={m.bond} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.heroLabel}>YOUR MANTRA</Text>
              <Text style={styles.mantra}>{s.mantra || 'One step at a time'}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={noteLocked} onPress={() => { tap(); router.push('/note'); }} style={({ pressed }) => [styles.noteBtn, noteLocked && { opacity: 0.7 }, pressed && { opacity: 0.85 }]}>
            <View style={[styles.noteDot, (noteLocked || noteRead) && { backgroundColor: colors.faint }]} />
            <Text style={styles.noteBtnText} numberOfLines={1}>{noteLabel}</Text>
            <ChevronIcon color={colors.ink} />
          </Pressable>
        </OkioGradient>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(120).duration(motion.enter)}>
          <Text style={styles.section}>{featured ? 'Your minute today' : 'All done today'}</Text>
          {featured ? (
            <OkioGradient style={styles.featuredWrap}>
              <Pressable accessibilityRole="button" onPress={() => openSlot(featured)} style={styles.featured}>
                <View style={{ flex: 1, gap: 8 }}>
                  <Text style={styles.featuredLabel}>{SLOT_TIME[featured].toUpperCase()} · 1 MIN</Text>
                  <Text style={styles.featuredTitle}>{SLOT_LABEL[featured]}</Text>
                  <Text style={type.muted} numberOfLines={3}>{sub[featured]}</Text>
                </View>
                {featured === 'midday' ? (
                  <Pressable accessibilityRole="checkbox" accessibilityLabel="Mark today's move as done" hitSlop={8} onPress={tickMove} style={styles.box} />
                ) : (
                  <View style={styles.go}><ChevronIcon color={colors.white} /></View>
                )}
              </Pressable>
            </OkioGradient>
          ) : null}
          {others.length ? (
            <Pressable onPress={() => { tap(); setShowMore(!showMore); }} hitSlop={8} style={{ paddingVertical: 12, alignItems: 'center' }}>
              <Text style={styles.link}>{showMore ? 'Hide' : 'More for today'}</Text>
            </Pressable>
          ) : null}
          {showMore ? <View style={{ gap: 8 }}>
            {others.map((slot) => {
              const done = slotDone(e, slot, s.method);
              return (
                <Pressable key={slot} accessibilityRole="button" accessibilityLabel={`${SLOT_LABEL[slot]}. ${sub[slot]}${done ? '. Done' : ''}`} onPress={() => openSlot(slot)} style={({ pressed }) => [styles.ritual, done && styles.ritualDone, pressed && { opacity: 0.8 }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.ritualTitle}>{SLOT_LABEL[slot]}</Text>
                    <Text style={[type.muted, { fontSize: fs.small }]} numberOfLines={1}>{sub[slot]}</Text>
                  </View>
                  {done ? <View style={styles.tick}><CheckIcon size={13} /></View> : slot === 'midday' ? <Pressable accessibilityRole="checkbox" accessibilityLabel="Mark today's move as done" hitSlop={8} onPress={tickMove} style={styles.boxSmall} /> : <ChevronIcon />}
                </Pressable>
              );
            })}
          </View> : null}
        </Animated.View>

        {allowed === false && SLOTS.some((x) => s.reminders[x].on) ? (
          <Pressable accessibilityRole="button" onPress={() => { tap(); void Linking.openSettings(); }} style={styles.planNudge}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.bodyStrong}>Reminders are off on this phone</Text>
              <Text style={type.muted}>Turn them on to get your mantra.</Text>
            </View>
            <ChevronIcon />
          </Pressable>
        ) : null}

        {/* Goals: always in sight. */}
        <View>
          <View style={styles.sectionRow}>
            <Text style={styles.section}>Your goals</Text>
            <Pressable onPress={() => { tap(); router.navigate('/goals'); }} hitSlop={8}><Text style={styles.link}>See all</Text></Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: gutter }} style={{ marginHorizontal: -gutter }}>
            {goals.map((g) => (
              <GoalCard key={g.id} goal={g} days={daysOnGoal(s.entries, g.id)} compact onPress={() => router.push({ pathname: '/goal/[id]', params: { id: g.id } })} />
            ))}
            <Pressable accessibilityRole="button" accessibilityLabel="New goal" onPress={newGoal} style={styles.addGoal}>
              <PlusIcon />
              <Text style={type.bodyStrong}>New goal</Text>
            </Pressable>
          </ScrollView>
        </View>

        {needsPlan(focus, day) && focus ? (
          <Pressable accessibilityRole="button" onPress={() => { tap(); router.push({ pathname: '/goal/[id]', params: { id: focus.id, plan: '1' } }); }} style={styles.planNudge}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={type.bodyStrong}>Make a backup plan</Text>
              <Text style={type.muted}>One tap. It makes reaching your goal more likely.</Text>
            </View>
            <ChevronIcon />
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Today's affirmation: ${affirmation}. Tap to hear it.`}
          onPress={() => { tap(); Speech.stop(); Speech.speak(affirmation, { rate: 0.9 }); }}
          style={styles.aff}
        >
          <Text style={type.label}>Today's affirmation · tap to hear it</Text>
          <Text style={styles.affText}>“{affirmation}”</Text>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.boardTop}>
            <Text style={styles.section}>Day {day} of {CYCLE_DAYS}</Text>
            <Text style={type.label}>{m.locked} days shown up</Text>
          </View>
          <Board total={CYCLE_DAYS} doneIdx={doneIdx} todayIdx={day - 1} todayDone={!!e.done} fill={okio.blue} />
          <View style={{ height: 8 }} />
        </View>
      </ScrollView>
      {toast ? (
        <Animated.View entering={FadeInDown.duration(motion.quick)} style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => {
              tap();
              s.write((x) => ({ ...x, midday: { ...x.midday, done: false } }));
              setToast(null);
            }}
          >
            <Text style={styles.toastUndo}>Undo</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.display, lineHeight: 40, letterSpacing: -1.4, color: colors.ink, marginTop: 4 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: okio.mist },
  streakText: { fontFamily: fonts.semibold, fontSize: fs.body, color: okio.deep },
  hero: { borderRadius: radius.lg, padding: 20, gap: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroLabel: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 1.2, color: onGradient.soft },
  mantra: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 30, letterSpacing: -0.8, color: colors.white },
  noteBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 52, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: onGradient.panel },
  noteDot: { width: 10, height: 10, borderRadius: radius.pill, backgroundColor: okio.violet },
  noteBtnText: { flex: 1, fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  section: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 24, letterSpacing: -0.5, color: colors.ink, marginBottom: 12 },
  link: { fontFamily: fonts.semibold, fontSize: fs.small, color: okio.blue },
  addGoal: { width: 120, minHeight: 156, borderRadius: radius.lg, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line, alignItems: 'center', justifyContent: 'center', gap: 8 },
  planNudge: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.lg, backgroundColor: okio.mist },
  aff: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: 20, gap: 8 },
  affText: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 28, letterSpacing: -0.6, color: colors.ink },
  featuredWrap: { borderRadius: radius.lg, padding: 2 },
  featured: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: radius.lg, backgroundColor: colors.white },
  featuredLabel: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 1, color: okio.blue },
  featuredTitle: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.7, color: colors.ink },
  go: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  box: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.ink },
  ritual: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 16, borderRadius: radius.md, backgroundColor: colors.card },
  ritualDone: { backgroundColor: okio.mist },
  ritualTitle: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  boxSmall: { width: 26, height: 26, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.faint },
  tick: { width: 26, height: 26, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: okio.blue },
  toast: { position: 'absolute', left: 20, right: 20, bottom: 112, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 52, borderRadius: radius.pill, backgroundColor: colors.ink },
  toastText: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.white },
  toastUndo: { fontFamily: fonts.semibold, fontSize: fs.small, color: okio.lilac },
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16 },
  boardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 16 },
});
