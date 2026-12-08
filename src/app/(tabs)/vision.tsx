import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CloseIcon, PlusIcon } from '@/components/icons';
import { fieldStyle, tap } from '@/components/ui';
import { isUnsafeGoal } from '@/data/manifest';
import { useAccent } from '@/lib/accent';
import { pickAvatar } from '@/lib/proof';
import { useOkio } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';

/** Her life, in pictures and sentences. Photos stay on the phone. */
export default function Vision() {
  const s = useOkio();
  const accent = useAccent();
  const { width } = useWindowDimensions();
  const [text, setText] = useState('');
  const col = (Math.min(width, 430) - gutter * 2 - 12) / 2;
  const unsafe = isUnsafeGoal(text);
  const addPhoto = async () => {
    tap();
    const uri = await pickAvatar('library', [3, 4]);
    if (uri) s.addVision({ uri });
  };
  const addText = () => {
    const t = text.trim();
    if (!t || unsafe) return;
    tap();
    s.addVision({ text: t });
    setText('');
  };
  // Two columns, filled one item at a time so the board stays balanced.
  const cols: (typeof s.vision)[] = [[], []];
  s.vision.forEach((v, i) => cols[i % 2].push(v));
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>Vision</Text>
        <View style={[styles.hero, { backgroundColor: accent.soft }]}>
          <Text style={[type.label, { color: accent.deep }]}>{s.ego.name || 'Her'}'s life</Text>
          <Text style={[styles.heroText, { color: accent.deep }]}>{s.ego.vision || 'Write one sentence about the life she lives.'}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="I live by the sea and work on my own terms"
            placeholderTextColor={colors.faint}
            style={[fieldStyle, { flex: 1 }]}
            onSubmitEditing={addText}
            returnKeyType="done"
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Add a photo" onPress={addPhoto} style={[styles.add, { backgroundColor: colors.ink }]}>
            <PlusIcon color={colors.white} />
          </Pressable>
        </View>
        {unsafe ? <Text style={[type.muted, { color: colors.danger, marginTop: -16 }]}>Okio keeps goals about how you feel, not numbers on a scale. Try "I feel strong and at home in my body".</Text> : null}
        {s.vision.length === 0 ? (
          <Pressable onPress={addPhoto} style={styles.empty}>
            <Text style={styles.emptyTitle}>Start her board</Text>
            <Text style={type.muted}>Add a photo of a place, a feeling, a morning. Or write a sentence above and press done.</Text>
          </Pressable>
        ) : (
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            {cols.map((c, ci) => (
              <View key={ci} style={{ width: col, gap: 12 }}>
                {c.map((v, i) => (
                  <View key={v.id} style={[styles.tile, v.uri ? { height: col * 1.33 } : { backgroundColor: (i + ci) % 2 ? colors.ink : accent.accent, padding: 16, minHeight: col * 0.8, justifyContent: 'flex-end' }]}>
                    {v.uri ? <Image source={{ uri: v.uri }} style={StyleSheet.absoluteFill} /> : <Text style={styles.tileText}>{v.text}</Text>}
                    <Pressable accessibilityRole="button" accessibilityLabel="Remove" hitSlop={8} onPress={() => { tap(); s.removeVision(v.id); }} style={styles.del}>
                      <CloseIcon size={12} color={colors.white} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 24 },
  h1: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.6, color: colors.ink },
  hero: { borderRadius: 28, padding: 24, gap: 8 },
  heroText: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 29, letterSpacing: -0.7 },
  add: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  empty: { borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line, padding: 24, gap: 8 },
  emptyTitle: { fontFamily: fonts.semibold, fontSize: 18, color: colors.ink },
  tile: { borderRadius: 24, overflow: 'hidden', backgroundColor: colors.card },
  tileText: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 23, letterSpacing: -0.4, color: colors.white },
  del: { position: 'absolute', top: 10, right: 10, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
});
