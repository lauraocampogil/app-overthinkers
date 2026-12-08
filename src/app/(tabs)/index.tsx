import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import * as Speech from 'expo-speech';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Board } from '@/components/arc';
import { CheckIcon, ChevronIcon, FlameIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { success, tap } from '@/components/ui';
import { actionFor, affirmationFor, CYCLE_DAYS, morningPrompt, SLOT_LABEL, SLOTS, type Slot } from '@/data/manifest';
import { useAccent } from '@/lib/accent';
import { addDays, todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay, fullDay, slotDone, slotNow, streak } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';

export default function Today() {
  const s = useOkio();
  const accent = useAccent();
  const okio = useMascot();
  if (!s.onboarded) return <Redirect href="/onboarding" />;

  const t = todayIso();
  const e = s.entries[t] ?? {};
  const day = cycleDay(s.cycleStart, t);
  const st = streak(s.entries, t);
  const now = slotNow();
  const affirmation = affirmationFor(s.ego, day);
  const action = e.midday?.action ?? actionFor(s.ego, day);
  const doneIdx = new Set<number>();
  for (let i = 0; i < CYCLE_DAYS; i++) if (s.entries[addDays(s.cycleStart, i)]?.done && addDays(s.cycleStart, i) !== t) doneIdx.add(i);
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const full = fullDay(e, s.method);
  const greeting = e.done ? (full ? "A full day. I'm glowing." : 'Today counts. Thank you for showing up.') : day === 1 ? "Day 1. I'm grey for now. Show up and I'll get my colours." : "I'm here. One ritual is enough today.";

  const sub: Record<Slot, string> = {
    morning: slotDone(e, 'morning', s.method) ? 'Written' : morningPrompt(s.method, s.ego),
    midday: action,
    evening: slotDone(e, 'evening', s.method) ? 'Written' : 'Three good things and something you noticed.',
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={type.label}>{date}</Text>
            <Text style={styles.h1}>
              Day {day}
              <Text style={styles.h1Of}> of {CYCLE_DAYS}</Text>
            </Text>
          </View>
          <View style={styles.streak} accessibilityLabel={`${st} day streak`}>
            <FlameIcon size={16} />
            <Text style={styles.streakText}>{st}</Text>
          </View>
        </View>

        <LinearGradient colors={[accent.soft, colors.bg]} style={styles.hero}>
          <View style={styles.heroTop}>
            <Mascot seed={okio.seed} size={104} mood={okio.mood} color={okio.color} bond={okio.bond} />
            <View style={styles.bubble}>
              <Text style={styles.bubbleText}>{greeting}</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/note')} style={({ pressed }) => [styles.noteBtn, pressed && { opacity: 0.8 }]}>
            <View style={[styles.noteDot, { backgroundColor: accent.accent }]} />
            <Text style={styles.noteBtnText}>{s.ego.name} left you a note</Text>
            <ChevronIcon color={colors.ink} />
          </Pressable>
        </LinearGradient>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Today's affirmation: ${affirmation}. Tap to hear it.`}
          onPress={() => {
            tap();
            Speech.stop();
            Speech.speak(affirmation, { rate: 0.9 });
          }}
          style={[styles.aff, { borderColor: accent.soft }]}
        >
          <Text style={type.label}>Today's affirmation · tap to hear it</Text>
          <Text style={styles.affText}>"{affirmation}"</Text>
        </Pressable>

        <View>
          <Text style={styles.section}>Today</Text>
          <Text style={[type.muted, { marginTop: -8, marginBottom: 12 }]}>One is enough for Okio. All three make it sparkle.</Text>
          <View style={{ gap: 8 }}>
            {SLOTS.map((slot) => {
              const done = slotDone(e, slot, s.method);
              const isNow = slot === now && !done;
              return (
                <Pressable
                  key={slot}
                  accessibilityRole="button"
                  accessibilityLabel={`${SLOT_LABEL[slot]}. ${sub[slot]}${done ? '. Done' : ''}`}
                  onPress={() => {
                    tap();
                    router.push({ pathname: '/ritual/[slot]', params: { slot } });
                  }}
                  style={({ pressed }) => [styles.ritual, isNow && { borderColor: colors.ink, borderWidth: 1.5 }, done && { backgroundColor: accent.soft, borderColor: accent.soft }, pressed && { opacity: 0.8 }]}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={[styles.ritualTitle, done && { color: accent.deep }]}>{SLOT_LABEL[slot]}</Text>
                      {isNow ? <Text style={styles.now}>NOW</Text> : null}
                    </View>
                    <Text style={[type.muted, done && { color: accent.deep }]} numberOfLines={2}>{sub[slot]}</Text>
                  </View>
                  {slot === 'midday' && !done ? (
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityLabel="Mark today's move as done"
                      hitSlop={8}
                      onPress={() => {
                        const locked = s.write((x) => ({ ...x, midday: { ...x.midday, action, done: true } }));
                        if (locked) {
                          success();
                          router.push('/celebrate');
                        } else tap();
                      }}
                      style={styles.box}
                    />
                  ) : done ? (
                    <View style={[styles.tick, { backgroundColor: accent.accent }]}><CheckIcon size={14} /></View>
                  ) : (
                    <ChevronIcon />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.boardTop}>
            <Text style={styles.section}>This cycle</Text>
            <Text style={type.label}>{okio.locked} / {CYCLE_DAYS} days</Text>
          </View>
          <Board total={CYCLE_DAYS} doneIdx={doneIdx} todayIdx={day - 1} todayDone={!!e.done} fill={accent.accent} />
          <Text style={[type.muted, { marginBottom: 16 }]}>Okio is {Math.round(okio.earned * 100)}% coloured. Fully coloured on day {CYCLE_DAYS}.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 24 },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  h1: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.6, color: colors.ink, marginTop: 4 },
  h1Of: { fontFamily: fonts.medium, fontSize: 20, letterSpacing: -0.4, color: colors.faint },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#FFF1EA' },
  streakText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.fire },
  hero: { borderRadius: 32, padding: 20, gap: 16 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: { flex: 1, backgroundColor: colors.bg, borderRadius: 20, borderTopLeftRadius: 4, paddingHorizontal: 16, paddingVertical: 12 },
  bubbleText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.ink },
  noteBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 52, paddingHorizontal: 16, borderRadius: 26, backgroundColor: colors.bg },
  noteDot: { width: 10, height: 10, borderRadius: 5 },
  noteBtnText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  aff: { borderWidth: 1.5, borderRadius: 24, padding: 20, gap: 8 },
  affText: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 30, letterSpacing: -0.6, color: colors.ink },
  section: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 24, letterSpacing: -0.5, color: colors.ink, marginBottom: 12 },
  ritual: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 24, borderWidth: 1, borderColor: colors.line, minHeight: 80 },
  ritualTitle: { fontFamily: fonts.semibold, fontSize: 18, letterSpacing: -0.3, color: colors.ink },
  now: { fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 0.6, color: colors.white, backgroundColor: colors.ink, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  box: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.faint },
  tick: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 24, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16 },
  boardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 16 },
});
