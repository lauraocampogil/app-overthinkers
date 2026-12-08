import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AffirmationPicker } from '@/components/goal';
import { Pattern } from '@/components/pattern';
import { BackBar, fieldStyle, PrimaryButton, Screen, success, tap } from '@/components/ui';
import { areaLabel, KIT, type Goal } from '@/data/manifest';
import { pickAvatar } from '@/lib/proof';
import { daysOnGoal } from '@/lib/ritual';
import { todayIso } from '@/lib/dates';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, type } from '@/theme';

/**
 * One goal: your words and why, a photo for your vision board, its affirmations, the manifestation
 * (your life when it's real), the backup plan (if this gets in the way, I'll do that), and progress.
 */
export default function GoalView() {
  const { id, plan: planFirst } = useLocalSearchParams<{ id: string; plan?: string }>();
  const s = useOkio();
  const goal = s.goals.find((g) => g.id === id);
  if (!goal) {
    return (
      <Screen>
        <BackBar />
        <Text style={[type.muted, { padding: gutter }]}>This goal no longer exists.</Text>
      </Screen>
    );
  }
  return <Editor goal={goal} planFirst={planFirst === '1'} days={daysOnGoal(s.entries, goal.id)} />;
}

function Editor({ goal, planFirst, days }: { goal: Goal; planFirst: boolean; days: number }) {
  const s = useOkio();
  const kit = KIT[goal.area];
  const [text, setText] = useState(goal.text);
  const [why, setWhy] = useState(goal.why ?? '');
  const [script, setScript] = useState(goal.script ?? '');
  const [obstacle, setObstacle] = useState(goal.obstacle ?? '');
  const [plan, setPlan] = useState(goal.plan ?? '');
  const [step, setStep] = useState(goal.step ?? '');
  const [editAff, setEditAff] = useState(false);
  const [bold, setBold] = useState(s.bold);
  const save = (patch: Partial<Goal>) => s.updateGoal(goal.id, patch);

  const planBlock = (
    <View style={styles.section} key="plan">
      <Text style={styles.h2}>Backup plan</Text>
      <Text style={styles.q}>What could get in the way?</Text>
      <View style={styles.wrap}>
        {kit.obstacles.map((o) => (
          <Pressable key={o} onPress={() => { tap(); setObstacle(o); save({ obstacle: o }); }} style={[styles.sugg, obstacle === o && styles.suggOn]}>
            <Text style={[styles.suggText, obstacle === o && { color: colors.white }]}>{o}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput value={obstacle} onChangeText={setObstacle} onEndEditing={() => save({ obstacle: obstacle.trim() })} placeholder="In your words" placeholderTextColor={colors.faint} style={fieldStyle} />
      <Text style={styles.q}>If that happens, then I will…</Text>
      <View style={styles.wrap}>
        {kit.plans.map((p) => (
          <Pressable key={p} onPress={() => { tap(); setPlan(p); save({ plan: p }); }} style={[styles.sugg, plan === p && styles.suggOn]}>
            <Text style={[styles.suggText, plan === p && { color: colors.white }]}>{p}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput value={plan} onChangeText={setPlan} onEndEditing={() => save({ plan: plan.trim() })} placeholder="If …, then I will …" placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 72, textAlignVertical: 'top' }]} multiline />
    </View>
  );

  return (
    <Screen>
      <BackBar title="Your goal" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={goal.photo ? 'Change photo' : 'Add a photo'}
            onPress={async () => {
              tap();
              const uri = await pickAvatar('library', [4, 3]);
              if (uri) save({ photo: uri });
            }}
          >
            {goal.photo ? (
              <Image source={{ uri: goal.photo }} style={styles.photo} />
            ) : (
              <View style={[styles.photo, styles.photoEmpty]}>
                <Pattern kind="hatch" />
                <Text style={[type.bodyStrong, { color: colors.ink }]}>+ Add a photo</Text>
              </View>
            )}
          </Pressable>

          <Text style={[type.overline, { marginBottom: -12 }]}>{areaLabel(goal.area)} goal</Text>
          <TextInput value={text} onChangeText={setText} onEndEditing={() => text.trim().length >= 4 && save({ text: text.trim() })} style={styles.title} multiline accessibilityLabel="Goal" />
          <TextInput value={why} onChangeText={setWhy} onEndEditing={() => save({ why: why.trim() || undefined })} placeholder="Why it matters to you" placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 48 }]} />
          <Text style={type.label}>{days} {days === 1 ? 'day' : 'days'} worked on{goal.achievedAt ? ` · achieved ${goal.achievedAt}` : ''}</Text>

          {planFirst ? planBlock : null}

          <View style={styles.section}>
            <View style={styles.row}>
              <Text style={styles.h2}>Affirmations</Text>
              <Pressable onPress={() => { tap(); setEditAff(!editAff); }} hitSlop={8}><Text style={styles.link}>{editAff ? 'Done' : 'Edit'}</Text></Pressable>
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
            <Text style={styles.h2}>Manifestation</Text>
            <TextInput value={script} onChangeText={setScript} onEndEditing={() => save({ script: script.trim() || undefined })} placeholder="It's real. I wake up and…" placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 160, textAlignVertical: 'top' }]} multiline />
          </View>

          {!planFirst ? planBlock : null}

          <View style={styles.section}>
            <Text style={styles.h2}>Your next small step</Text>
            <TextInput value={step} onChangeText={setStep} onEndEditing={() => save({ step: step.trim() || undefined })} placeholder={kit.moves[0]} placeholderTextColor={colors.faint} style={fieldStyle} />
          </View>

          {goal.achievedAt ? (
            <PrimaryButton variant="ghost" label="Not achieved yet" onPress={() => save({ achievedAt: undefined })} />
          ) : (
            <PrimaryButton
              label="I achieved it"
              onPress={() => {
                success();
                save({ achievedAt: todayIso() });
                router.back();
              }}
            />
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              Alert.alert('Delete this goal?', 'Its affirmations and plan go too. Your journal stays.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => { s.removeGoal(goal.id); router.back(); } },
              ])
            }
            style={{ alignItems: 'center', paddingVertical: 8 }}
          >
            <Text style={[type.bodyStrong, { color: colors.danger }]}>Delete goal</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingBottom: 64, gap: 16 },
  photo: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg },
  photoEmpty: { alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.card },
  title: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 27, letterSpacing: -0.5, color: colors.ink, padding: 0 },
  section: { gap: 12, marginTop: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.5, color: colors.ink },
  q: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, marginTop: 4 },
  link: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline' },
  aff: { padding: 16, borderRadius: radius.md, backgroundColor: okio.violet },
  affText: { fontFamily: fonts.semibold, fontSize: fs.body, lineHeight: 23, color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sugg: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.card, maxWidth: '100%' },
  suggOn: { backgroundColor: colors.ink },
  suggText: { fontFamily: fonts.medium, fontSize: fs.small, lineHeight: 19, color: colors.ink },
});
