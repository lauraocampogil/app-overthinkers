import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GoalCard } from '@/components/goal';
import { BlobBlock } from '@/components/blob';
import { PlusIcon } from '@/components/icons';
import { tap } from '@/components/ui';
import { useT } from '@/i18n';
import { activeGoals, FREE_GOALS, suggestAffirmations } from '@/data/manifest';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, type } from '@/theme';

/** Your goals in one place, the mantra on top, achieved goals kept as proof. */
export default function Goals() {
  const t = useT();
  const s = useOkio();
  const active = activeGoals(s.goals);
  const achieved = s.goals.filter((g) => g.achievedAt);
  const open = (id: string) => router.push({ pathname: '/goal/[id]', params: { id } });
  const add = () => {
    tap();
    if (active.length >= FREE_GOALS && !isPro(s.plan)) router.push({ pathname: '/paywall', params: { from: 'goals' } });
    else router.push('/goal/new');
  };
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 4 }}>
          <Text style={styles.h1}>{t('goals.title')}</Text>
          <Text style={type.muted}>{t('goals.sky')}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => { tap(); router.push('/profile'); }}>
          <BlobBlock color={colors.ink} pattern="stars" light seed={4} style={styles.mantra}>
            <Text style={[type.overline, { color: okio.lilac }]}>{t('goals.mantra')}</Text>
            <Text style={styles.mantraText}>{s.mantra}</Text>
          </BlobBlock>
        </Pressable>

        <View style={{ gap: 12 }}>
          {active.length === 0 ? (
            <View style={styles.empty}>
              <Text style={type.bodyStrong}>{t('goals.empty')}</Text>
            </View>
          ) : null}
          {active.map((g, i) => (
            <GoalCard key={g.id} goal={g} index={i} onPress={() => open(g.id)} />
          ))}
          <Pressable accessibilityRole="button" onPress={add} style={styles.add}>
            <PlusIcon />
            <Text style={type.bodyStrong}>{t('goals.new')}</Text>
            {active.length >= FREE_GOALS && !isPro(s.plan) ? <Text style={styles.pro}>{t('common.pro')}</Text> : null}
          </Pressable>
        </View>


        {s.wishes.length ? (
          <View style={{ gap: 10 }}>
            <Text style={styles.h2}>{t('goals.wishes')}</Text>
            {s.wishes.map((w) => (
              <View key={w.id} style={styles.wish}>
                <Text style={[type.bodyStrong, { flex: 1 }]}>{w.text}</Text>
                <Pressable accessibilityRole="button" onPress={() => {
                  tap();
                  if (active.length >= FREE_GOALS && !isPro(s.plan)) return router.push({ pathname: '/paywall', params: { from: 'goals' } });
                  s.addGoal({ area: 'selflove', text: w.text, affirmations: [suggestAffirmations('selflove', s.bold)[0]] });
                  s.removeWish(w.id);
                }} style={styles.wishBtn}><Text style={styles.wishBtnText}>{t('goals.makeGoal')}</Text></Pressable>
              </View>
            ))}
          </View>
        ) : null}

        {achieved.length ? (
          <View style={{ gap: 12 }}>
            <Text style={styles.h2}>{t('goals.achieved')}</Text>
            {achieved.map((g) => (
              <GoalCard key={g.id} goal={g} onPress={() => open(g.id)} />
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 140, gap: 32 },
  h1: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  h2: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.5, color: colors.ink },
  mantra: { padding: 24, gap: 4 },
  mantraText: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.white },
  empty: { borderRadius: radius.lg, padding: 20, gap: 4, backgroundColor: colors.card },
  wish: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: okio.lilac, borderRadius: radius.lg, padding: 16 },
  wishBtn: { backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: 14, height: 36, justifyContent: 'center' },
  wishBtnText: { fontFamily: fonts.semibold, fontSize: fs.caption, color: colors.white },
  add: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 64, borderRadius: radius.pill, backgroundColor: colors.card },
  pro: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 0.4, color: colors.white, backgroundColor: okio.violet, borderRadius: radius.xs, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
});
