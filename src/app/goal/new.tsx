import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AffirmationPicker } from '@/components/goal';
import { fieldStyle, PrimaryButton, success, tap } from '@/components/ui';
import { AREA_IDS, isUnsafeGoal, kitOf, suggestAffirmations, TOP_AREAS, type AreaId } from '@/data/manifest';
import { useT } from '@/i18n';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, radius, type } from '@/theme';

/** A new goal in two screens: what you want (tap one or write it), then the words that feel true. */
export default function NewGoal() {
  const t = useT();
  const s = useOkio();
  const [step, setStep] = useState(0);
  const [area, setArea] = useState<AreaId | null>(null);
  const [more, setMore] = useState(false);
  const [text, setText] = useState('');
  const [bold, setBold] = useState(s.bold);
  const [picked, setPicked] = useState<string[]>([]);
  const unsafe = isUnsafeGoal(text);
  const goalArea: AreaId = area ?? 'selflove';
  const can = step === 0 ? text.trim().length >= 3 && !unsafe : picked.length > 0;
  const next = () => {
    tap();
    if (step === 0) {
      setPicked([suggestAffirmations(goalArea, bold)[0]]);
      return setStep(1);
    }
    s.addGoal({ area: goalArea, text: text.trim(), affirmations: picked });
    success();
    router.back();
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {step === 0 ? (
          <Animated.View entering={FadeInDown.duration(400)} style={{ gap: 16 }}>
            <Text style={styles.h1}>{t('newgoal.title')}</Text>
            <Text style={type.muted}>{t('newgoal.sub')}</Text>
            <View style={styles.wrap}>
              {(more ? AREA_IDS : TOP_AREAS).map((a) => {
                const ex = kitOf(a).example;
                const on = text === ex;
                return (
                  <Pressable key={a} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { tap(); setArea(a); setText(ex); }} style={[styles.chip, on && styles.chipOn]}>
                    <Text style={[styles.chipText, on && { color: colors.white }]}>{ex}</Text>
                  </Pressable>
                );
              })}
              {!more ? <Pressable onPress={() => { tap(); setMore(true); }} style={styles.chip}><Text style={styles.chipText}>{t('newgoal.more')}</Text></Pressable> : null}
            </View>
            <Text style={[type.label, { marginTop: 8 }]}>{t('newgoal.own')}</Text>
            <TextInput value={area && text === kitOf(area).example ? '' : text} onChangeText={(v) => { setText(v); setArea(null); }} placeholder={t('newgoal.ownPh')} placeholderTextColor={colors.faint} style={fieldStyle} />
            {unsafe ? <Text style={styles.warn}>{t('newgoal.unsafe')}</Text> : null}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInDown.duration(400)} style={{ gap: 16 }}>
            <Text style={styles.h1}>{t('newgoal.affirm')}</Text>
            <Text style={type.muted}>{t('newgoal.affirmSub')}</Text>
            <AffirmationPicker area={goalArea} bold={bold} setBold={(b) => { setBold(b); setPicked([suggestAffirmations(goalArea, b)[0]]); }} picked={picked} setPicked={setPicked} />
          </Animated.View>
        )}
      </ScrollView>
      <View style={styles.foot}>
        <PrimaryButton label={step === 0 ? t('common.continue') : t('newgoal.save')} disabled={!can} onPress={next} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: 32, paddingBottom: 24 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 12 },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  warn: { fontFamily: fonts.regular, fontSize: fs.small, color: colors.danger },
  foot: { paddingHorizontal: gutter, paddingBottom: 32, paddingTop: 8 },
});
