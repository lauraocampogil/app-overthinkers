import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GoalCard, OkioGradient } from '@/components/goal';
import { PlusIcon } from '@/components/icons';
import { tap } from '@/components/ui';
import { activeGoals, FREE_GOALS } from '@/data/manifest';
import { parse } from '@/lib/dates';
import { daysOnGoal, signs } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, gutter, okio, type } from '@/theme';

/** Your goals in one place, the mantra on top, achieved goals kept as proof, and the signs you got closer. */
export default function Goals() {
  const s = useOkio();
  const active = activeGoals(s.goals);
  const achieved = s.goals.filter((g) => g.achievedAt);
  const proof = signs(s.entries).slice(0, 6);
  const open = (id: string) => router.push({ pathname: '/goal/[id]', params: { id } });
  const add = () => {
    tap();
    if (active.length >= FREE_GOALS && !isPro(s.plan)) router.push({ pathname: '/paywall', params: { from: 'goals' } });
    else router.push('/goal/new');
  };
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.h1}>Goals</Text>
        <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/profile'); }}>
          <OkioGradient style={styles.mantra}>
            <Text style={styles.mantraLabel}>YOUR MANTRA</Text>
            <Text style={styles.mantraText}>{s.mantra || 'Choose a mantra'}</Text>
          </OkioGradient>
        </Pressable>

        <View style={{ gap: 12 }}>
          {active.map((g) => (
            <GoalCard key={g.id} goal={g} days={daysOnGoal(s.entries, g.id)} onPress={() => open(g.id)} />
          ))}
          <Pressable accessibilityRole="button" onPress={add} style={styles.add}>
            <PlusIcon />
            <Text style={type.bodyStrong}>New goal</Text>
            {active.length >= FREE_GOALS && !isPro(s.plan) ? <Text style={styles.pro}>PRO</Text> : null}
          </Pressable>
        </View>

        {proof.length ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.h2}>Signs you got closer</Text>
            {proof.map((p) => (
              <View key={p.date} style={styles.sign}>
                <Text style={styles.signDate}>{parse(p.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</Text>
                <Text style={[type.body, { flex: 1 }]}>{p.text}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {achieved.length ? (
          <View style={{ gap: 12 }}>
            <Text style={styles.h2}>Achieved</Text>
            {achieved.map((g) => (
              <GoalCard key={g.id} goal={g} days={daysOnGoal(s.entries, g.id)} onPress={() => open(g.id)} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 128, gap: 24 },
  h1: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.6, color: colors.ink },
  h2: { fontFamily: fonts.semibold, fontSize: 20, letterSpacing: -0.5, color: colors.ink },
  mantra: { borderRadius: 28, padding: 24, gap: 6 },
  mantraLabel: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.2, color: 'rgba(255,255,255,0.8)' },
  mantraText: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 32, letterSpacing: -0.9, color: colors.white },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 64, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line },
  pro: { fontFamily: fonts.semibold, fontSize: 10, letterSpacing: 0.4, color: colors.white, backgroundColor: okio.violet, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: 'hidden' },
  sign: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 18, backgroundColor: colors.card },
  signDate: { fontFamily: fonts.semibold, fontSize: 13, color: okio.blue, width: 48 },
});
