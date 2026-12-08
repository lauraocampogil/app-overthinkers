import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackBar, Screen } from '@/components/ui';
import { MOODS } from '@/data/journal';
import { parse } from '@/lib/dates';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, radius, type } from '@/theme';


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
        {(['morning', 'evening'] as const).map((w) => {
          const p = e.journal?.[w];
          if (!p) return null;
          return (
            <View key={w} style={styles.block}>
              <Text style={type.label}>{w === 'morning' ? 'Morning page' : 'Evening page'}{p.at ? ` · ${p.at}` : ''}{p.mood ? ` · ${MOODS[p.mood - 1]}` : ''}</Text>
              {p.answers.map((a) => (
                <View key={a.q} style={{ gap: 4 }}>
                  <Text style={[type.muted, { fontSize: fs.caption }]}>{a.q}</Text>
                  <Text style={styles.text}>{a.a}</Text>
                </View>
              ))}
            </View>
          );
        })}
        {e.unload?.thoughts?.length ? block('Emptied my head', e.unload.thoughts.map((x) => `${x.kind === 'let' ? 'Let go · ' : x.kind === 'act' ? 'Do · ' : x.kind === 'want' ? 'Want · ' : ''}${x.text}`).join('\n')) : null}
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
