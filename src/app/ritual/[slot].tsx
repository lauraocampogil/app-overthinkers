import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { CheckIcon } from '@/components/icons';
import { fieldStyle, PrimaryButton, success, tap } from '@/components/ui';
import { actionFor, affirmationFor, morningPrompt, repsFor, SLOT_LABEL, type Slot } from '@/data/manifest';
import { useAccent, type Accent } from '@/lib/accent';
import { hhmm, todayIso } from '@/lib/dates';
import { cycleDay, slotDone, type Entry } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';

const MOODS = ['Heavy', 'Low', 'Okay', 'Good', 'Glowing'];

/** One ritual. Saves as you go; when it makes the day count, Okio celebrates. */
export default function Ritual() {
  const { slot: raw } = useLocalSearchParams<{ slot: string }>();
  const slot = (['morning', 'midday', 'evening'].includes(raw) ? raw : 'morning') as Slot;
  const s = useOkio();
  const accent = useAccent();
  const t = todayIso();
  const e: Entry = s.entries[t] ?? {};
  const day = cycleDay(s.cycleStart, t);
  const affirmation = affirmationFor(s.ego, day);
  const reps = repsFor(s.method, slot);

  const save = (patch: (x: Entry) => Entry) => {
    const wasEvening = slotDone(e, 'evening', s.method);
    const locked = s.write(patch);
    const after = useOkio.getState().entries[t] ?? {};
    const eveningNow = !wasEvening && slotDone(after, 'evening', s.method);
    if (locked || (eveningNow && !s.paywallSeen && !isPro(s.plan))) {
      success();
      router.replace('/celebrate');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={type.label}>{SLOT_LABEL[slot]} · day {day}</Text>
        {slot === 'morning' ? <Morning e={e} save={save} reps={reps} affirmation={affirmation} accent={accent} /> : null}
        {slot === 'midday' ? <Midday e={e} save={save} reps={reps} affirmation={affirmation} accent={accent} action={e.midday?.action ?? actionFor(s.ego, day)} ego={s.ego.name} /> : null}
        {slot === 'evening' ? <Evening e={e} save={save} reps={reps} affirmation={affirmation} accent={accent} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type P = { e: Entry; save: (patch: (x: Entry) => Entry) => void; reps: number; affirmation: string; accent: Accent };

function Morning({ e, save, reps, affirmation, accent }: P) {
  const s = useOkio();
  const [text, setText] = useState(e.morning?.text ?? '');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  if (reps) {
    return (
      <>
        <Text style={styles.h1}>Say it until you believe it.</Text>
        <Reps label={affirmation} need={reps} have={e.morning?.reps ?? []} accent={accent} onChange={(list) => save((x) => ({ ...x, morning: { ...x.morning, reps: list, at: hhmm() } }))} />
      </>
    );
  }
  return (
    <>
      <Text style={styles.h1}>{morningPrompt(s.method, s.ego)}</Text>
      <Text style={type.muted}>Present tense. "I woke up rested, I…"</Text>
      <TextInput value={text} onChangeText={setText} multiline autoFocus placeholder="Today I…" placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 220, textAlignVertical: 'top' }]} accessibilityLabel="Your script for today" />
      <Text style={[styles.counter, words >= 8 && { color: accent.deep }]}>{words >= 8 ? 'Enough to count. Keep going if you like.' : `${8 - words} more words to count`}</Text>
      <PrimaryButton label="Save" disabled={words < 8} onPress={() => {
        save((x) => ({ ...x, morning: { ...x.morning, text, at: hhmm() } }));
        if (words >= 8) router.back();
      }} />
    </>
  );
}

function Midday({ e, save, reps, affirmation, accent, action, ego }: P & { action: string; ego: string }) {
  const done = !!e.midday?.done;
  return (
    <>
      <Text style={styles.h1}>What would {ego} do right now?</Text>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        onPress={() => {
          tap();
          save((x) => ({ ...x, midday: { ...x.midday, action, done: !done, at: hhmm() } }));
        }}
        style={[styles.action, done && { backgroundColor: accent.soft, borderColor: accent.soft }]}
      >
        <View style={[styles.box, done && { backgroundColor: accent.accent, borderColor: accent.accent }]}>{done ? <CheckIcon size={14} /> : null}</View>
        <Text style={[styles.actionText, done && { color: accent.deep }]}>{action}</Text>
      </Pressable>
      {reps ? <Reps label={affirmation} need={reps} have={e.midday?.reps ?? []} accent={accent} onChange={(list) => save((x) => ({ ...x, midday: { ...x.midday, reps: list } }))} /> : null}
    </>
  );
}

function Evening({ e, save, reps, affirmation, accent }: P) {
  const [g, setG] = useState<string[]>(e.evening?.gratitude ?? ['', '', '']);
  const [sign, setSign] = useState(e.evening?.sign ?? '');
  const mood = e.evening?.mood;
  const persist = (patch: Partial<NonNullable<Entry['evening']>>) => save((x) => ({ ...x, evening: { ...x.evening, gratitude: g, sign, ...patch, at: hhmm() } }));
  const filled = g.filter((x) => x.trim()).length;
  return (
    <>
      <Text style={styles.h1}>Three good things from today.</Text>
      {[0, 1, 2].map((i) => (
        <TextInput
          key={i}
          value={g[i]}
          onChangeText={(v) => setG(g.map((x, j) => (j === i ? v : x)))}
          onEndEditing={() => persist({})}
          placeholder={['Something small that made you smile', 'Someone you are glad exists', 'Something you did well'][i]}
          placeholderTextColor={colors.faint}
          style={fieldStyle}
          accessibilityLabel={`Good thing ${i + 1}`}
        />
      ))}
      <Text style={styles.q}>Something good you noticed today</Text>
      <TextInput value={sign} onChangeText={setSign} onEndEditing={() => persist({})} placeholder="A conversation, a message, a moment…" placeholderTextColor={colors.faint} style={fieldStyle} />
      <Text style={styles.q}>How do you feel?</Text>
      <View style={styles.moods}>
        {MOODS.map((m, i) => (
          <Pressable key={m} accessibilityRole="radio" accessibilityState={{ selected: mood === i + 1 }} onPress={() => { tap(); persist({ mood: i + 1 }); }} style={[styles.mood, mood === i + 1 && { backgroundColor: colors.ink }]}>
            <Text style={[styles.moodText, mood === i + 1 && { color: colors.white }]}>{m}</Text>
          </Pressable>
        ))}
      </View>
      {reps ? <Reps label={affirmation} need={reps} have={e.evening?.reps ?? []} accent={accent} onChange={(list) => save((x) => ({ ...x, evening: { ...x.evening, gratitude: g, sign, reps: list } }))} /> : null}
      <PrimaryButton label={filled >= 3 ? 'Close the day' : `${3 - filled} more to count`} disabled={filled < 3} onPress={() => {
        persist({});
        if (filled >= 3) router.back();
      }} />
    </>
  );
}

/** Write the affirmation once, then tap for each repetition (writing it 55 times on a keyboard helps no one). */
function Reps({ label, need, have, accent, onChange }: { label: string; need: number; have: string[]; accent: Accent; onChange: (list: string[]) => void }) {
  const [typed, setTyped] = useState(have.length ? label : '');
  const ready = typed.trim().length > 4;
  const count = have.length;
  const scale = useSharedValue(1);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <View style={{ gap: 12 }}>
      <Text style={styles.q}>Write it once</Text>
      <TextInput value={typed} onChangeText={setTyped} placeholder={label} placeholderTextColor={colors.faint} style={fieldStyle} multiline accessibilityLabel="Your affirmation" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Repeat. ${count} of ${need}`}
        disabled={!ready || count >= need}
        onPress={() => {
          tap();
          scale.value = withSequence(withSpring(0.94, { damping: 12, stiffness: 400 }), withSpring(1));
          onChange([...have, typed.trim()]);
        }}
        style={{ alignSelf: 'center', opacity: ready ? 1 : 0.4 }}
      >
        <Animated.View style={[styles.rep, { backgroundColor: count >= need ? accent.accent : accent.soft }, pop]}>
          <Text style={[styles.repNum, { color: count >= need ? colors.white : accent.deep }]}>{count}</Text>
          <Text style={[styles.repOf, { color: count >= need ? colors.white : accent.deep }]}>{count >= need ? 'done' : `of ${need} · tap`}</Text>
        </Animated.View>
      </Pressable>
      <Text style={[type.muted, { textAlign: 'center' }]}>Say it in your head each time you tap.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: 32, paddingBottom: 48, gap: 16 },
  h1: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, letterSpacing: -0.9, color: colors.ink },
  q: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink, marginTop: 8 },
  counter: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted, textAlign: 'right' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line },
  actionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: colors.ink },
  box: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.faint, alignItems: 'center', justifyContent: 'center' },
  moods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  mood: { height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.card, justifyContent: 'center' },
  moodText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink },
  rep: { width: 160, height: 160, borderRadius: 80, alignItems: 'center', justifyContent: 'center' },
  repNum: { fontFamily: fonts.num, fontSize: 56, lineHeight: 60, letterSpacing: -2 },
  repOf: { fontFamily: fonts.semibold, fontSize: 13 },
});
