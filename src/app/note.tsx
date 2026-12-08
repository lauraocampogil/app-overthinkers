import * as Speech from 'expo-speech';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Mascot } from '@/components/Mascot';
import { Ambient, tap } from '@/components/ui';
import { affirmationOfDay, goalOfDay, noteFromFuture } from '@/data/manifest';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio as brand, radius, type } from '@/theme';

/** Today's note from your future self: readable, or read out loud (Pro). */
export default function Note() {
  const s = useOkio();
  const okio = useMascot();
  const [speaking, setSpeaking] = useState(false);
  const day = cycleDay(s.cycleStart, todayIso());
  const note = noteFromFuture(s.futureName, s.mantra, goalOfDay(s.goals, day), affirmationOfDay(s.goals, day), day);
  useEffect(() => {
    s.seeNote();
    return () => void Speech.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <Ambient height={320} />
    <ScrollView contentContainerStyle={styles.body}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mascot seed={okio.seed} size={56} mood="happy" color={okio.color} bond={okio.bond} />
        <View>
          <Text style={type.label}>A note from</Text>
          <Text style={styles.from}>{s.futureName || 'Future you'}</Text>
        </View>
      </View>
      <View style={[styles.paper, { backgroundColor: brand.mist }]}>
        <Text style={[styles.text, { color: brand.deep }]}>{note}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          tap();
          if (!isPro(s.plan)) {
            router.push({ pathname: '/paywall', params: { from: 'audio' } });
            return;
          }
          if (speaking) {
            Speech.stop();
            setSpeaking(false);
            return;
          }
          setSpeaking(true);
          Speech.speak(note.replace(/—/g, ''), { rate: 0.92, onDone: () => setSpeaking(false), onStopped: () => setSpeaking(false) });
        }}
        style={[styles.listen, { backgroundColor: colors.ink }]}
      >
        <Text style={styles.listenText}>{speaking ? 'Stop' : isPro(s.plan) ? 'Listen to this note' : 'Listen to this note · Pro'}</Text>
      </Pressable>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: 32, paddingBottom: 48, gap: 20 },
  from: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.6, color: colors.ink },
  paper: { borderRadius: radius.lg, padding: 24 },
  text: { fontFamily: fonts.medium, fontSize: fs.body, lineHeight: 27 },
  listen: { height: 56, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  listenText: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.white },
});
