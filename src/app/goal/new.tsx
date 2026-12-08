import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AffirmationPicker } from '@/components/goal';
import { Chip, fieldStyle, PrimaryButton, success } from '@/components/ui';
import { AREAS, isUnsafeGoal, KIT, suggestAffirmations, TOP_AREAS, type AreaId } from '@/data/manifest';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter } from '@/theme';

/** A new goal in three small steps (Hick's law): area, your words, one affirmation. */
export default function NewGoal() {
  const s = useOkio();
  const [step, setStep] = useState(0);
  const [area, setArea] = useState<AreaId | null>(null);
  const [more, setMore] = useState(false);
  const [text, setText] = useState('');
  const [bold, setBold] = useState(s.bold);
  const [picked, setPicked] = useState<string[]>([]);
  const unsafe = isUnsafeGoal(text);
  const can = [!!area, text.trim().length >= 4 && !unsafe, picked.length > 0][step];
  const next = () => {
    if (step < 2) return setStep(step + 1);
    if (!area) return;
    s.addGoal({ area, text: text.trim(), affirmations: picked });
    success();
    router.back();
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {step === 0 ? (
          <>
            <Text style={styles.h1}>Which area?</Text>
            <View style={styles.wrap}>
              {AREAS.filter((a) => more || TOP_AREAS.includes(a.id)).map((a) => (
                <Chip key={a.id} label={a.label} on={area === a.id} onPress={() => { setArea(a.id); setPicked([suggestAffirmations(a.id, bold)[0]]); }} />
              ))}
              {!more ? <Chip label="More" on={false} onPress={() => setMore(true)} /> : null}
            </View>
          </>
        ) : null}
        {step === 1 ? (
          <>
            <Text style={styles.h1}>What do you want?</Text>
            <TextInput value={text} onChangeText={setText} autoFocus placeholder={area ? KIT[area].example : ''} placeholderTextColor={colors.faint} style={[fieldStyle, styles.big]} multiline />
            {unsafe ? <Text style={styles.warn}>Okio keeps goals about how you feel, not numbers on a scale.</Text> : null}
          </>
        ) : null}
        {step === 2 && area ? (
          <>
            <Text style={styles.h1}>Pick the one that feels true.</Text>
            <AffirmationPicker area={area} bold={bold} setBold={setBold} picked={picked} setPicked={setPicked} />
          </>
        ) : null}
      </ScrollView>
      <View style={styles.foot}>
        <PrimaryButton label={step < 2 ? 'Continue' : 'Add goal'} disabled={!can} onPress={next} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: 32, paddingBottom: 24, gap: 16 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 27, letterSpacing: -0.5, color: colors.ink },
  big: { fontFamily: fonts.semibold, fontSize: fs.heading, minHeight: 110, textAlignVertical: 'top' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warn: { fontFamily: fonts.regular, fontSize: fs.small, color: colors.danger },
  foot: { paddingHorizontal: gutter, paddingBottom: 32, paddingTop: 8 },
});
