import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Mascot } from '@/components/Mascot';
import { tap } from '@/components/ui';
import { noteFromHer } from '@/data/manifest';
import { useAccent } from '@/lib/accent';
import { todayIso } from '@/lib/dates';
import { useMascot } from '@/lib/mascot';
import { cycleDay } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, gutter, type } from '@/theme';

/** Today's note from her, readable or read out loud. */
export default function Note() {
  const s = useOkio();
  const accent = useAccent();
  const okio = useMascot();
  const [speaking, setSpeaking] = useState(false);
  const note = noteFromHer(s.ego, cycleDay(s.cycleStart, todayIso()));
  useEffect(() => () => void Speech.stop(), []);
  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mascot seed={okio.seed} size={56} mood="happy" color={okio.color} bond={okio.bond} />
        <View>
          <Text style={type.label}>A note from</Text>
          <Text style={styles.from}>{s.ego.name}</Text>
        </View>
      </View>
      <View style={[styles.paper, { backgroundColor: accent.soft }]}>
        <Text style={[styles.text, { color: accent.deep }]}>{note}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          tap();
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
        <Text style={styles.listenText}>{speaking ? 'Stop' : 'Listen to her note'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, paddingTop: 32, paddingBottom: 48, gap: 20 },
  from: { fontFamily: fonts.semibold, fontSize: 24, letterSpacing: -0.6, color: colors.ink },
  paper: { borderRadius: 28, padding: 24 },
  text: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 27 },
  listen: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  listenText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.white },
});
