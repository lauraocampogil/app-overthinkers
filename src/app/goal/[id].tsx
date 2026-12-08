import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AffirmationPicker } from '@/components/goal';
import { Pattern } from '@/components/pattern';
import { BackBar, fieldStyle, PrimaryButton, Screen, success, tap } from '@/components/ui';
import { areaLabel, kitOf, type Goal } from '@/data/manifest';
import { useT } from '@/i18n';
import { parse, todayIso } from '@/lib/dates';
import { pickAvatar } from '@/lib/proof';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, type } from '@/theme';

/** One goal: your words and why, a photo, your affirmation, picturing it done, a backup plan, the next step. */
export default function GoalView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goal = useOkio((s) => s.goals.find((g) => g.id === id));
  if (!goal) {
    return (
      <Screen>
        <BackBar />
      </Screen>
    );
  }
  return <Editor goal={goal} />;
}

function Editor({ goal }: { goal: Goal }) {
  const t = useT();
  const s = useOkio();
  const kit = kitOf(goal.area);
  const [text, setText] = useState(goal.text);
  const [why, setWhy] = useState(goal.why ?? '');
  const [script, setScript] = useState(goal.script ?? '');
  const [plan, setPlan] = useState(goal.plan ?? '');
  const [step, setStep] = useState(goal.step ?? '');
  const [editAff, setEditAff] = useState(false);
  const [bold, setBold] = useState(s.bold);
  const save = (patch: Partial<Goal>) => s.updateGoal(goal.id, patch);

  return (
    <Screen>
      <BackBar title={t('goal.title')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Pressable accessibilityRole="button" accessibilityLabel={t('goal.photo')} onPress={async () => { tap(); const uri = await pickAvatar('library', [4, 3]); if (uri) save({ photo: uri }); }}>
            {goal.photo ? (
              <Image source={{ uri: goal.photo }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.photoEmpty]}>
                <Pattern kind="hatch" />
                <Text style={[type.bodyStrong, { color: colors.ink }]}>{t('goal.photo')}</Text>
              </View>
            )}
          </Pressable>

          <View style={{ gap: 4 }}>
            <Text style={type.overline}>{areaLabel(goal.area)}</Text>
            <TextInput value={text} onChangeText={setText} onEndEditing={() => text.trim().length >= 3 && save({ text: text.trim() })} style={styles.title} multiline accessibilityLabel={t('goal.title')} />
            {goal.achievedAt ? <Text style={type.label}>{t('goal.achievedOn', { date: parse(goal.achievedAt).toLocaleDateString(t.locale, { day: 'numeric', month: 'long' }) })}</Text> : null}
          </View>
          <TextInput value={why} onChangeText={setWhy} onEndEditing={() => save({ why: why.trim() || undefined })} placeholder={t('goal.why')} placeholderTextColor={colors.faint} style={fieldStyle} multiline />

          <View style={styles.section}>
            <View style={styles.row}>
              <Text style={styles.h2}>{t('goal.affirm')}</Text>
              <Pressable onPress={() => { tap(); setEditAff(!editAff); }} hitSlop={8}><Text style={styles.link}>{editAff ? t('common.done') : t('goal.edit')}</Text></Pressable>
            </View>
            {editAff ? (
              <AffirmationPicker area={goal.area} bold={bold} setBold={setBold} picked={goal.affirmations} setPicked={(a) => a.length && save({ affirmations: a })} max={3} />
            ) : (
              goal.affirmations.map((a) => (
                <View key={a} style={styles.aff}><Text style={styles.affText}>“{a}”</Text></View>
              ))
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.h2}>{t('goal.script')}</Text>
            <TextInput value={script} onChangeText={setScript} onEndEditing={() => save({ script: script.trim() || undefined })} placeholder={t('goal.scriptPh')} placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 140, textAlignVertical: 'top' }]} multiline />
          </View>

          <View style={styles.section}>
            <Text style={styles.h2}>{t('goal.plan')}</Text>
            <TextInput value={plan} onChangeText={setPlan} onEndEditing={() => save({ plan: plan.trim() || undefined })} placeholder={t('goal.planPh')} placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 72, textAlignVertical: 'top' }]} multiline />
            {!plan ? <Text style={[type.muted, { fontSize: fs.caption }]}>{t('goal.planEx', { p: kit.plan })}</Text> : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.h2}>{t('goal.step')}</Text>
            <TextInput value={step} onChangeText={setStep} onEndEditing={() => save({ step: step.trim() || undefined })} placeholder={kit.moves[0]} placeholderTextColor={colors.faint} style={fieldStyle} multiline />
          </View>

          {!goal.achievedAt ? (
            <PrimaryButton label={t('goal.achieve')} onPress={() => { success(); save({ achievedAt: todayIso() }); router.back(); }} />
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Alert.alert(t('goal.deleteQ'), undefined, [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('common.delete'), style: 'destructive', onPress: () => { s.removeGoal(goal.id); router.back(); } },
              ])
            }
            style={{ alignItems: 'center', paddingVertical: 8 }}
          >
            <Text style={[type.bodyStrong, { color: colors.danger }]}>{t('goal.delete')}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingBottom: 64, gap: 20 },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg },
  photoEmpty: { alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.card, overflow: 'hidden' },
  title: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink, padding: 0 },
  section: { gap: 12, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.5, color: colors.ink },
  link: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline' },
  aff: { padding: 16, borderRadius: radius.md, backgroundColor: okio.role.you },
  affText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 23, color: colors.ink },
});
