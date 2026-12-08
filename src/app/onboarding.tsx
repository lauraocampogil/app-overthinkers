import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Mascot } from '@/components/Mascot';
import { Chip, fieldStyle, PrimaryButton, tap } from '@/components/ui';
import { affirmationFor, AREAS, isUnsafeGoal, METHODS, noteFromHer, REMINDER_TIMES as TIMES, SLOT_LABEL, SLOTS, TRAITS, type MethodId, type Slot } from '@/data/manifest';
import { useAccent } from '@/lib/accent';
import { askPermission } from '@/lib/notifications';
import { DEFAULT_REMINDERS, useOkio, type Reminders } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';

const LAST = 8;

/** Nine short steps: who you are, who she is, how you practise, when she writes to you. Her card at the end. */
export default function Onboarding() {
  const seed = useOkio((s) => s.seed) || 'okio';
  const finish = useOkio((s) => s.finishOnboarding);
  const accent = useAccent();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [minor, setMinor] = useState<boolean | null>(null);
  const [egoName, setEgoName] = useState('');
  const [traits, setTraits] = useState<string[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [vision, setVision] = useState('');
  const [method, setMethod] = useState<MethodId>('scripting');
  const [reminders, setReminders] = useState<Reminders>(DEFAULT_REMINDERS);

  const ego = { name: egoName.trim() || `${name.trim() || 'Future'} 2.0`, traits, areas, vision: vision.trim() };
  const unsafe = isUnsafeGoal(vision);
  const can =
    step === 1 ? !!name.trim() && minor !== null :
    step === 3 ? traits.length > 0 :
    step === 4 ? areas.length > 0 :
    step === 5 ? vision.trim().length > 8 && !unsafe :
    true;
  const toggle = (list: string[], set: (v: string[]) => void, v: string, max = 9) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : list.length < max ? [...list, v] : list);
  const next = async () => {
    if (step === 7 && SLOTS.some((s) => reminders[s].on)) await askPermission();
    if (step < LAST) return setStep(step + 1);
    finish({ name: name.trim(), minor: !!minor, ego, method, reminders });
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.top}>
          {step > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setStep(step - 1)} hitSlop={12}>
              <Text style={styles.back}>Back</Text>
            </Pressable>
          ) : <View />}
          <View style={styles.dots}>
            {Array.from({ length: LAST }, (_, i) => (
              <View key={i} style={[styles.dot, i < step && { backgroundColor: colors.ink }]} />
            ))}
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {step === 0 ? (
            <View style={{ alignItems: 'center', gap: 16, paddingTop: 32 }}>
              <Mascot seed={seed} size={200} mood="calm" color={0} bond={0} />
              <Text style={[styles.h1, { textAlign: 'center' }]}>Become her.{'\n'}A little every day.</Text>
              <Text style={[type.muted, { textAlign: 'center', maxWidth: 300 }]}>Write like your future self. Act like her. Okio starts grey and gets its colours as you show up.</Text>
            </View>
          ) : null}

          {step === 1 ? (
            <>
              <Text style={styles.h1}>First, you.</Text>
              <TextInput value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={colors.faint} style={fieldStyle} autoFocus autoCapitalize="words" />
              <Text style={styles.q}>How old are you?</Text>
              <View style={styles.wrap}>
                <Chip label="Under 18" on={minor === true} onPress={() => setMinor(true)} />
                <Chip label="18 or older" on={minor === false} onPress={() => setMinor(false)} />
              </View>
              <Text style={styles.small}>We ask so Okio can keep things safe and private for you.</Text>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Text style={styles.h1}>Name your alter ego.</Text>
              <Text style={type.muted}>The version of you who already has it together. She'll write to you every day.</Text>
              <TextInput value={egoName} onChangeText={setEgoName} placeholder={`${name.trim() || 'Lola'} 2.0`} placeholderTextColor={colors.faint} style={[fieldStyle, styles.egoInput]} autoFocus />
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Text style={styles.h1}>Who is {ego.name}?</Text>
              <Text style={type.muted}>Pick up to three. She…</Text>
              <View style={styles.wrap}>
                {TRAITS.map((t) => <Chip key={t} label={t} on={traits.includes(t)} onPress={() => toggle(traits, setTraits, t, 3)} />)}
              </View>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <Text style={styles.h1}>What are you working on?</Text>
              <View style={styles.wrap}>
                {AREAS.map((a) => <Chip key={a} label={a} on={areas.includes(a)} onPress={() => toggle(areas, setAreas, a)} />)}
              </View>
            </>
          ) : null}

          {step === 5 ? (
            <>
              <Text style={styles.h1}>One sentence from her life.</Text>
              <Text style={type.muted}>Present tense, as if it's already true.</Text>
              <TextInput value={vision} onChangeText={setVision} placeholder="By summer 2027, I run my own studio and wake up calm." placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 120 }]} multiline autoFocus />
              {unsafe ? (
                <Text style={[styles.small, { color: colors.danger }]}>Okio doesn't work with weight or body-size goals. Try how you want to feel: strong, calm, at home in your body.</Text>
              ) : null}
            </>
          ) : null}

          {step === 6 ? (
            <>
              <Text style={styles.h1}>How do you want to practise?</Text>
              <View style={{ gap: 8 }}>
                {METHODS.map((m) => {
                  const on = method === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      onPress={() => {
                        tap();
                        setMethod(m.id);
                      }}
                      style={[styles.method, on && { borderColor: colors.ink, backgroundColor: colors.card }]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={styles.methodName}>{m.name}</Text>
                        {m.pro ? <Text style={styles.pro}>PRO</Text> : <Text style={[styles.pro, { color: accent.deep, borderColor: accent.deep }]}>FREE</Text>}
                      </View>
                      <Text style={type.muted}>{m.blurb}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}

          {step === 7 ? (
            <>
              <Text style={styles.h1}>When should {ego.name} write to you?</Text>
              <Text style={type.muted}>One note a day is plenty. Add more if you like.</Text>
              {SLOTS.map((slot) => (
                <View key={slot} style={styles.rem}>
                  <View style={styles.remHead}>
                    <Text style={styles.methodName}>{SLOT_LABEL[slot]}</Text>
                    <Chip label={reminders[slot].on ? 'On' : 'Off'} on={reminders[slot].on} onPress={() => setReminders({ ...reminders, [slot]: { ...reminders[slot], on: !reminders[slot].on } })} />
                  </View>
                  {reminders[slot].on ? (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                      {TIMES[slot].map((t) => (
                        <Chip key={t} label={t} on={reminders[slot].time === t} onPress={() => setReminders({ ...reminders, [slot]: { on: true, time: t } })} />
                      ))}
                    </ScrollView>
                  ) : null}
                </View>
              ))}
            </>
          ) : null}

          {step === 8 ? (
            <>
              <View style={[styles.card, { backgroundColor: accent.soft }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Mascot seed={seed} size={72} mood="happy" color={0} bond={0} />
                  <View style={{ flex: 1 }}>
                    <Text style={[type.label, { color: accent.deep }]}>Meet</Text>
                    <Text style={[styles.h1, { fontSize: 32, lineHeight: 36 }]}>{ego.name}</Text>
                  </View>
                </View>
                <Text style={[styles.quote, { color: accent.deep }]}>"{affirmationFor(ego, 0)}"</Text>
                <View style={styles.wrap}>
                  {traits.map((t) => <Text key={t} style={[styles.tag, { color: accent.deep }]}>She {t}</Text>)}
                </View>
              </View>
              <Text style={styles.q}>Her first note to you</Text>
              <View style={styles.note}>
                <Text style={styles.noteText}>{noteFromHer(ego, 0)}</Text>
              </View>
            </>
          ) : null}
        </ScrollView>

        <View style={styles.foot}>
          <PrimaryButton label={step === 0 ? 'Get started' : step === LAST ? 'Start day 1' : 'Continue'} disabled={!can} onPress={next} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, height: 48 },
  back: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 16, height: 4, borderRadius: 2, backgroundColor: colors.line },
  body: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 32, gap: 16 },
  h1: { fontFamily: fonts.semibold, fontSize: 36, lineHeight: 40, letterSpacing: -1.4, color: colors.ink },
  q: { fontFamily: fonts.semibold, fontSize: 18, letterSpacing: -0.3, color: colors.ink, marginTop: 8 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.muted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  egoInput: { fontFamily: fonts.semibold, fontSize: 28, letterSpacing: -0.8, minHeight: 72 },
  method: { borderWidth: 1.5, borderColor: colors.line, borderRadius: 20, padding: 16, gap: 4 },
  methodName: { fontFamily: fonts.semibold, fontSize: 18, letterSpacing: -0.3, color: colors.ink },
  pro: { fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 0.4, color: colors.muted, borderWidth: 1, borderColor: colors.faint, borderRadius: 6, paddingHorizontal: 4 },
  rem: { borderWidth: 1, borderColor: colors.line, borderRadius: 20, padding: 16, gap: 12 },
  remHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { borderRadius: 32, padding: 20, gap: 16 },
  quote: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.4 },
  tag: { fontFamily: fonts.medium, fontSize: 13, backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' },
  note: { backgroundColor: colors.card, borderRadius: 24, padding: 20 },
  noteText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.ink },
  foot: { paddingHorizontal: gutter, paddingBottom: 8, paddingTop: 8 },
});
