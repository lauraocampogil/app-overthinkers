import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AffirmationPicker } from '@/components/goal';
import { Chip, fieldStyle, PrimaryButton, success } from '@/components/ui';
import { AREAS, isUnsafeGoal, KIT, suggestAffirmations, type AreaId } from '@/data/manifest';
import { useOkio } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';

/** A new goal in one sheet: area, your words, why, affirmations. The backup plan comes later, on day 3. */
export default function NewGoal() {
  const s = useOkio();
  const [area, setArea] = useState<AreaId | null>(null);
  const [text, setText] = useState('');
  const [why, setWhy] = useState('');
  const [bold, setBold] = useState(s.bold);
  const [picked, setPicked] = useState<string[]>([]);
  const unsafe = isUnsafeGoal(text);
  const can = !!area && text.trim().length >= 4 && !unsafe && picked.length > 0;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>New goal</Text>
        <Text style={styles.q}>Area</Text>
        <View style={styles.wrap}>
          {AREAS.map((a) => (
            <Chip key={a.id} label={a.label} on={area === a.id} onPress={() => { setArea(a.id); setPicked([suggestAffirmations(a.id, bold)[0]]); }} />
          ))}
        </View>
        <Text style={styles.q}>What do you want?</Text>
        <TextInput value={text} onChangeText={setText} placeholder={area ? KIT[area].example : 'In your own words, ideally with a when'} placeholderTextColor={colors.faint} style={[fieldStyle, { minHeight: 88, textAlignVertical: 'top' }]} multiline />
        {unsafe ? <Text style={styles.warn}>Okio keeps goals about how you feel, not numbers on a scale.</Text> : null}
        <Text style={styles.q}>Why does it matter? <Text style={type.muted}>(optional)</Text></Text>
        <TextInput value={why} onChangeText={setWhy} placeholder="Because…" placeholderTextColor={colors.faint} style={fieldStyle} />
        {area ? (
          <>
            <Text style={styles.q}>Affirmations</Text>
            <AffirmationPicker area={area} bold={bold} setBold={setBold} picked={picked} setPicked={setPicked} />
          </>
        ) : null}
        <PrimaryButton
          label="Add goal"
          disabled={!can}
          onPress={() => {
            if (!area) return;
            s.addGoal({ area, text: text.trim(), why: why.trim() || undefined, affirmations: picked });
            success();
            router.back();
          }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: 32, paddingBottom: 48, gap: 12 },
  h1: { fontFamily: fonts.semibold, fontSize: 30, letterSpacing: -1, color: colors.ink, marginBottom: 8 },
  q: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink, marginTop: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warn: { fontFamily: fonts.regular, fontSize: 14, color: colors.danger },
});
