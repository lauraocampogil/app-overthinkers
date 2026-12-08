import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BackBar, Screen } from '@/components/ui';
import { feelingById } from '@/data/feelings';
import { useT, type Key } from '@/i18n';
import { parse } from '@/lib/dates';
import type { Page } from '@/lib/ritual';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, radius, type } from '@/theme';

/** One day, read-only: its pages, and older notes from earlier versions. */
export default function EntryView() {
  const t = useT();
  const { date } = useLocalSearchParams<{ date: string }>();
  const e = useOkio((s) => s.entries[date]) ?? {};
  const title = parse(date).toLocaleDateString(t.locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const line = (label: string, body?: string | null) =>
    body ? (
      <View key={label} style={{ gap: 4 }}>
        <Text style={[type.muted, { fontSize: fs.caption }]}>{label}</Text>
        <Text style={styles.text}>{body}</Text>
      </View>
    ) : null;
  const page = (p: Page | undefined, label: string) => {
    if (!p) return null;
    const f = feelingById(p.feeling);
    return (
      <View key={label} style={styles.block}>
        <Text style={type.label}>{label}{p.at ? ` · ${p.at}` : ''}</Text>
        {line(t('entry.feeling'), f ? t(f.key) : null)}
        {line(t('entry.thoughts'), p.thoughts?.map((x) => `• ${x.text}`).join('\n'))}
        {line(t('entry.step'), p.step ? `${p.step.done ? '✓ ' : ''}${p.step.text}${p.step.when ? ` · ${t(p.step.when as Key)}` : ''}` : null)}
        {line(t('entry.tomorrow'), p.tomorrow)}
        {line(t('entry.good'), p.good)}
      </View>
    );
  };
  const older = [e.morning?.text, e.midday?.action, e.evening?.sign, ...(e.evening?.gratitude ?? [])].filter((x) => x?.trim());
  return (
    <Screen>
      <BackBar title={title} />
      <ScrollView contentContainerStyle={styles.body}>
        {page(e.journal?.morning, t('page.morning'))}
        {page(e.journal?.evening, t('page.evening'))}
        {older.length ? (
          <View style={styles.block}>
            <Text style={type.label}>{t('entry.older')}</Text>
            {older.map((x) => <Text key={x} style={styles.text}>{x}</Text>)}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: gutter, gap: 16, paddingBottom: 48 },
  block: { borderRadius: radius.lg, backgroundColor: colors.card, padding: 20, gap: 12 },
  text: { fontFamily: fonts.regular, fontSize: fs.body, lineHeight: 25, color: colors.ink },
});
