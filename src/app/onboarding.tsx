import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Board, Level, RuleRow } from '@/components/arc';
import { Mascot } from '@/components/Mascot';
import { ModePicker } from '@/components/ModePicker';
import { Label, PrimaryButton, Screen, tap } from '@/components/ui';
import { arcById } from '@/data/arcs';
import { projection } from '@/lib/progression';
import { useArc, type Mode } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

const FIRST = ['detox7', '75soft', '75hard', 'monk30'];

/**
 * Value before money: name, arc, who's in it, then the person sees their own board and rules.
 * Only after that, and only for Pro arcs or duos/squads, does the paywall appear.
 */
export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [arcId, setArcId] = useState('75soft');
  const [mode, setMode] = useState<Mode>('solo');
  const finish = useArc((s) => s.finishOnboarding);
  const setNameOnly = useArc((s) => s.setName);
  const hours = useArc((s) => s.screenHours);
  const setHours = useArc((s) => s.setScreenHours);
  const proj = projection(hours);
  const arc = arcById(arcId)!;
  const LAST = 6;
  const seed = useArc((s) => s.seed) || 'okio';

  const start = () => {
    if (arc.pro || mode !== 'solo') {
      setNameOnly(name.trim());
      useArc.setState({ onboarded: true });
      router.replace('/');
      router.push({ pathname: '/paywall', params: { arc: arcId, mode } });
      return;
    }
    finish(name.trim(), arcId, mode);
    router.replace('/');
  };

  const steps = (
    <View style={styles.steps}>
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <View key={i} style={[styles.step, i <= step && { backgroundColor: colors.ink }]} />
      ))}
    </View>
  );

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {step === 0 ? (
            <>
              <Mascot seed={seed} size={170} mood="calm" color={0} bond={0} />
              <Text style={styles.hero}>Pick an arc.{'\n'}Prove it daily.{'\n'}Never break the chain.</Text>
              <Text style={[type.muted, { fontSize: 17, lineHeight: 24 }]}>75 Hard, Monk Mode, Dopamine Detox and more. Alone, with a partner, or with your squad.</Text>
              <View style={{ marginTop: 12 }}>
                <Board total={75} doneIdx={new Set(Array.from({ length: 33 }, (_, i) => i))} todayIdx={33} todayDone={false} />
              </View>
            </>
          ) : null}
          {step === 1 ? (
            <>
              {steps}
              <Text style={styles.q}>What should your squad call you?</Text>
              <TextInput value={name} onChangeText={setName} placeholder="First name" autoFocus maxLength={20} autoComplete="given-name" style={styles.input} returnKeyType="next" onSubmitEditing={() => name.trim() && setStep(2)} />
            </>
          ) : null}
          {step === 2 ? (
            <>
              {steps}
              <Text style={styles.q}>Choose your first arc</Text>
              {FIRST.map((id) => {
                const a = arcById(id)!;
                const on = id === arcId;
                return (
                  <Pressable
                    key={id}
                    onPress={() => {
                      tap();
                      setArcId(id);
                    }}
                    style={[styles.pick, on && { borderColor: colors.ink }]}
                  >
                    <View style={[styles.tile, on && { backgroundColor: colors.ink }]}>
                      <Text style={[styles.tileNum, on && { color: colors.white }]}>{a.days}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={type.bodyStrong}>{a.name}</Text>
                      <Text style={type.muted} numberOfLines={2}>
                        {a.blurb}
                      </Text>
                    </View>
                    <Level value={a.level} />
                  </Pressable>
                );
              })}
            </>
          ) : null}
          {step === 3 ? (
            <>
              {steps}
              <Text style={styles.q}>Who's in it with you?</Text>
              <ModePicker value={mode} onChange={setMode} pro={false} />
              <Text style={type.muted}>Squads share one streak. If one person misses, everyone starts again.</Text>
            </>
          ) : null}
          {step === 4 ? (
            <>
              {steps}
              <Text style={styles.q}>How many hours a day are you on your phone?</Text>
              <Text style={type.muted}>Check Screen Time if you're not sure. Most people guess low.</Text>
              <View style={styles.hours}>
                {[2, 3, 4, 5, 6, 7, 8, 9].map((h) => (
                  <Pressable
                    key={h}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: hours === h }}
                    onPress={() => {
                      tap();
                      setHours(h);
                    }}
                    style={[styles.hour, hours === h && { backgroundColor: colors.ink, borderColor: colors.ink }]}
                  >
                    <Text style={[styles.hourNum, hours === h && { color: colors.white }]}>{h === 9 ? '9+' : h}</Text>
                    <Text style={[styles.hourUnit, hours === h && { color: colors.faint }]}>h</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
          {step === 5 ? (
            <>
              {steps}
              <Text style={type.label}>Your projection</Text>
              <Text style={styles.big}>{proj.yearsOnPhone}</Text>
              <Text style={styles.q}>years of your life on your phone, at this pace.</Text>
              <View style={styles.proj}>
                <View style={styles.projRow}>
                  <Text style={type.bodyStrong}>Without an arc</Text>
                  <Text style={styles.projNum}>{proj.yearsOnPhone} yrs</Text>
                </View>
                <View style={styles.projTrack}><View style={[styles.projFill, { width: '100%', backgroundColor: colors.faint }]} /></View>
                <View style={[styles.projRow, { marginTop: 14 }]}>
                  <Text style={type.bodyStrong}>With {arc.name}</Text>
                  <Text style={[styles.projNum, { color: colors.fire }]}>+{proj.yearsBack} yrs back</Text>
                </View>
                <View style={styles.projTrack}><View style={[styles.projFill, { width: '65%', backgroundColor: colors.ink }]} /></View>
              </View>
              <Text style={type.muted}>People who finish an arc cut their screen time by about a third. That time is yours again.</Text>
            </>
          ) : null}
          {step === LAST ? (
            <>
              {steps}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Mascot seed={seed} size={64} mood="happy" color={0} bond={0} />
                <Text style={[type.muted, { flex: 1 }]}>This is your Okio. It starts grey and lights up a little with every day you lock in. Fully lit on day {arc.days}.</Text>
              </View>
              <Text style={styles.q}>Your {arc.name} starts today</Text>
              <View style={styles.card}>
                <Label>
                  {arc.name} · {mode === 'solo' ? 'Solo' : mode === 'duo' ? 'Duo' : 'Squad'}
                </Label>
                <Text style={styles.dayNum}>
                  1<Text style={styles.dayOf}> / {arc.days}</Text>
                </Text>
                <Board total={arc.days} doneIdx={new Set()} todayIdx={0} todayDone={false} />
              </View>
              <View style={styles.list}>
                {arc.rules.map((r, i) => (
                  <View key={r.title} style={i > 0 && { borderTopWidth: 1, borderTopColor: colors.line }}>
                    <RuleRow title={r.title} detail={r.detail} on={false} />
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </ScrollView>
        <View style={styles.foot}>
          <PrimaryButton
            label={step === 0 ? 'Get started' : step === 5 ? 'Get my years back' : step === LAST ? 'Start day 1' : 'Continue'}
            disabled={step === 1 && !name.trim()}
            onPress={() => (step === LAST ? start() : setStep(step + 1))}
          />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 24, paddingTop: 20, gap: 14, flexGrow: 1 },
  hero: { fontFamily: fonts.displayHeavy, fontSize: 40, lineHeight: 42, letterSpacing: -1.8, color: colors.ink, marginTop: 18 },
  steps: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  step: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.line },
  q: { fontFamily: fonts.display, fontSize: 30, lineHeight: 33, letterSpacing: -1.1, color: colors.ink, marginBottom: 6 },
  input: { height: 58, borderRadius: 29, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, paddingHorizontal: 20, fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, paddingRight: 16, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line },
  tile: { width: 52, height: 52, borderRadius: 15, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  tileNum: { fontFamily: fonts.num, fontSize: 22, color: colors.ink },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  hour: { width: '23%', flexGrow: 1, height: 72, borderRadius: 20, borderWidth: 1.5, borderColor: colors.line, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', paddingTop: 18, gap: 2 },
  hourNum: { fontFamily: fonts.num, fontSize: 30, color: colors.ink },
  hourUnit: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  big: { fontFamily: fonts.num, fontSize: 132, lineHeight: 132, letterSpacing: -4, color: colors.ink },
  proj: { backgroundColor: colors.card, borderRadius: 24, padding: 18, gap: 8 },
  projRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  projNum: { fontFamily: fonts.num, fontSize: 18, color: colors.ink },
  projTrack: { height: 10, borderRadius: 5, backgroundColor: colors.cardDeep, overflow: 'hidden' },
  projFill: { height: 10, borderRadius: 5 },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 18, gap: 10 },
  dayNum: { fontFamily: fonts.num, fontSize: 56, lineHeight: 56, letterSpacing: -2, color: colors.ink },
  dayOf: { fontFamily: fonts.medium, fontSize: 17, letterSpacing: 0, color: colors.muted },
  list: { backgroundColor: colors.card, borderRadius: 24, paddingHorizontal: 16 },
  foot: { padding: 20, paddingTop: 8 },
});
