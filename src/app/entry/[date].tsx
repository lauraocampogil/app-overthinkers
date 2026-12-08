import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackBar, Screen } from '@/components/ui';
import { parse } from '@/lib/dates';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, radius, type } from '@/theme';

const MOODS = ['Heavy', 'Low', 'Okay', 'Good', 'Glowing'];

/** One journal day, read-only. */
export default function EntryView() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const e = useOkio((s) => s.entries[date]) ?? {};
  const title = parse(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const block = (label: string, body?: string | null) =>
    body ? (
      <View style={styles.block}>
        <Text style={type.label}>{label}</Text>
        <Text style={styles.text}>{body}</Text>
      </View>
    ) : null;
  return (
    <Screen>
      <BackBar title={title} />
      <ScrollView contentContainerStyle={styles.body}>
        {block(`Morning${e.morning?.at ? ` · ${e.morning.at}` : ''}`, e.morning?.text || (e.morning?.reps?.length ? `${e.morning.reps[0]}  ×${e.morning.reps.length}` : null))}
        {block('Small move', e.midday?.action ? `${e.midday.done ? '✓ ' : ''}${e.midday.action}` : null)}
        {block('Good things', e.evening?.gratitude?.filter((x) => x.trim()).map((x) => `• ${x}`).join('\n'))}
        {block('A sign I got closer', e.evening?.sign)}
        {block('Mood', e.evening?.mood ? MOODS[e.evening.mood - 1] : null)}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, gap: 16, paddingBottom: 48 },
  block: { borderRadius: radius.lg, backgroundColor: colors.card, padding: 20, gap: 8 },
  text: { fontFamily: fonts.regular, fontSize: fs.body, lineHeight: 25, color: colors.ink },
});
