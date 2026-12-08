import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Glow } from '@/components/goal';
import { BlobBlock } from '@/components/blob';
import { CheckIcon, CloseIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { PrimaryButton, tap } from '@/components/ui';
import { activeGoals } from '@/data/manifest';
import { addDays, parse, todayIso } from '@/lib/dates';
import { askPermission } from '@/lib/notifications';
import { useMascot } from '@/lib/mascot';
import { purchase, restore, type PlanId } from '@/lib/purchases';
import { useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, onGradient, radius, type } from '@/theme';

/**
 * Built from what the top-grossing subscription apps share (Cal AI, Blinkist, Calm, Duolingo, Lose It!):
 * 1. Two priming screens before the price: "try it free" and "we'll remind you before it ends"
 *    (Blinkist's honest trial: more trial starts, far fewer complaints; it also earns the notification opt-in).
 * 2. The paywall: a headline that uses what the person told us, the trial timeline with Today already
 *    ticked, two plan cards with yearly pre-selected and the monthly price crossed out, "No payment due now".
 * No free-trial toggle: App Review rejects it since February 2026. A 3-day trial on yearly only (like Cal AI):
 * long trials mostly get cancelled anyway (in Europe 55% of trials are cancelled within 24 hours, Adapty 2026).
 * Soft by default ("Continue with Free"); set ALLOW_FREE to false to test a hard paywall, which
 * converts about 5x more installs to paid in RevenueCat's 2026 data.
 */
const ALLOW_FREE = true;

const PLANS: { id: PlanId; title: string; price: string; amount: string; unit: string; was?: string; per: string; trial: number; badge?: string }[] = [
  { id: 'yearly', title: 'Yearly', price: '€29.99 a year', amount: '€29.99', unit: '/ year', was: '€83.88', per: '€0.58 a week', trial: 3, badge: 'SAVE 64%' },
  { id: 'monthly', title: 'Monthly', price: '€6.99 a month', amount: '€6.99', unit: '/ month', per: '€1.62 a week', trial: 0 },
];

type Reason = 'onboarding' | 'goals' | 'method' | 'audio' | 'streak' | 'reminders';
const HEADLINE: Record<Reason, (goal: string) => string> = {
  onboarding: (g) => (g ? `Your plan for “${g}” is ready` : 'Your plan is ready'),
  goals: () => 'Manifest all your goals',
  method: () => 'Unlock 369 and 55×5',
  audio: () => 'Hear your affirmations',
  streak: () => '3 days in a row. Keep it going.',
  reminders: () => 'Reminders all day long',
};

/** Shown at the end of onboarding, after a 3-day streak, and when you tap something Pro. Never blocks the free ritual. */
export default function Paywall() {
  const { from } = useLocalSearchParams<{ from?: Reason }>();
  const reason: Reason = from && from in HEADLINE ? from : 'goals';
  const s = useOkio();
  const m = useMascot();
  const [plan, setPlanId] = useState<PlanId>('yearly');
  // Priming screens only after onboarding; contextual paywalls go straight to the offer.
  const [page, setPage] = useState(reason === 'onboarding' ? 0 : 2);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const p = PLANS.find((x) => x.id === plan)!;
  const goal = activeGoals(s.goals)[0]?.text ?? '';
  const fmt = (n: number) => parse(addDays(todayIso(), n)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  // Hick's law: three perks, one line each.
  const perks = ['Unlimited goals', 'Morning and evening journal pages', 'Hear your note, 3 reminders a day'];
  const trial = PLANS[0].trial;
  const timeline = [
    ['Today', 'Everything unlocks'],
    [`${fmt(trial - 1)}`, 'We remind you'],
    [`${fmt(trial)}`, `${PLANS[0].price}, cancel anytime before`],
  ];

  const leave = () => {
    if (reason === 'onboarding') router.replace('/');
    else router.back();
  };
  const buy = async () => {
    setBusy(true);
    setError('');
    const ok = await purchase(plan);
    setBusy(false);
    if (!ok) return setError('It didn’t go through, and nothing was charged. Try again or tap Restore.');
    s.setPlan(plan, p.trial);
    leave();
  };

  if (page < 2) {
    const first = page === 0;
    return (
      <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
        <Animated.View key={page} entering={FadeInDown.duration(400)} style={styles.prime}>
          {first ? (
            <>
              <Text style={styles.primeTitle}>Try Okio for free.</Text>
              <View style={styles.primeArt}>
                <Glow size={260}>
                  <Mascot seed={m.seed} size={160} mood="happy" color={0.9} bond={0.6} />
                </Glow>
                {s.mantra ? <Text style={styles.mantra}>{s.mantra}</Text> : null}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.primeTitle}>We’ll remind you before it ends.</Text>
              <View style={styles.bellWrap}>
                <BlobBlock color={okio.violet} pattern="stars" seed={2} style={styles.bell}><Text style={styles.bellText}>{trial}</Text></BlobBlock>
                <View style={styles.notif}>
                  <Text style={styles.notifApp}>OKIO · day {trial - 1} of {trial}</Text>
                  <Text style={styles.notifText}>Your free trial ends tomorrow.</Text>
                </View>
              </View>
            </>
          )}
        </Animated.View>
        <View style={styles.foot}>
          <PrimaryButton
            label={first ? 'Try it free' : 'Continue'}
            onPress={async () => {
              tap();
              if (!first) await askPermission();
              setPage(page + 1);
            }}
          />
          <Text style={styles.fine}>No payment due now</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: 'center', marginTop: 8 }}>
          {ALLOW_FREE ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => { tap(); leave(); }} style={styles.close} hitSlop={8}>
              <CloseIcon size={14} color={colors.ink} />
            </Pressable>
          ) : null}
          <Mascot seed={m.seed} size={120} mood="happy" color={0.9} bond={0.6} />
        </View>
        <BlobBlock color={okio.violet} pattern="stars" seed={6} style={styles.hero}>
          <Text style={styles.heroLabel}>Okio Pro</Text>
          <Text style={styles.title}>{HEADLINE[reason](goal)}</Text>
        </BlobBlock>

        <View style={{ gap: 8 }}>
          {PLANS.map((o) => {
            const on = plan === o.id;
            return (
              <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { tap(); setPlanId(o.id); }} style={[styles.plan, on && styles.planOn]}>
                <View style={[styles.radio, on && styles.radioOn]} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={[type.bodyStrong, { fontFamily: fonts.semibold }]}>{o.title}</Text>
                    {o.badge ? <Text style={styles.badge}>{o.badge}</Text> : null}
                  </View>
                  <Text style={[type.muted, { fontSize: fs.small }]}>{o.trial ? `${o.trial} days free, then billed yearly` : 'Billed monthly, no trial'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.per}>{o.was ? <Text style={styles.was}>{o.was} </Text> : null}{o.amount}<Text style={styles.unit}> {o.unit}</Text></Text>
                  <Text style={[type.muted, { fontSize: fs.caption }]}>{o.per}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.tl}>
          {timeline.map(([t, d], i) => (
            <View key={t} style={styles.tlRow}>
              <View style={{ alignItems: 'center' }}>
                <View style={[styles.tlDot, i === 0 && { backgroundColor: colors.ink, borderColor: colors.ink }]}>{i === 0 ? <CheckIcon size={9} color={colors.white} /> : null}</View>
                {i < timeline.length - 1 ? <View style={styles.tlLine} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: i < timeline.length - 1 ? 16 : 0 }}>
                <Text style={type.bodyStrong}>{t}</Text>
                <Text style={[type.muted, { fontSize: fs.small }]}>{d}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 16 }}>
          {perks.map((t) => (
            <View key={t} style={styles.perk}>
              <View style={styles.tick}><CheckIcon size={13} color={colors.white} /></View>
              <Text style={[type.bodyStrong, { flex: 1 }]}>{t}</Text>
            </View>
          ))}
        </View>

        {error ? <Text style={[type.muted, { color: colors.danger }]}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.foot}>
        <PrimaryButton label={busy ? 'One moment…' : p.trial ? 'Start for free' : 'Continue'} onPress={buy} disabled={busy} />
        <Text style={styles.fine}>{p.trial ? `${p.trial} days free, then ${p.price}. Renews automatically. Cancel anytime in Settings at least 24 hours before.` : `${p.price}. Renews automatically. Cancel anytime in Settings.`}</Text>
        {ALLOW_FREE ? (
          <Pressable onPress={() => { tap(); leave(); }} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 8 }}>
            <Text style={[type.bodyStrong, { color: colors.muted, fontSize: fs.small }]}>Continue with Free</Text>
          </Pressable>
        ) : null}
        <View style={styles.links}>
          <Pressable onPress={async () => { const ok = await restore(); if (ok) { s.setPlan('yearly'); leave(); } }}><Text style={styles.link}>Restore</Text></Pressable>
          <Pressable onPress={() => Linking.openURL('https://okio.app/terms')}><Text style={styles.link}>Terms</Text></Pressable>
          <Pressable onPress={() => Linking.openURL('https://okio.app/privacy')}><Text style={styles.link}>Privacy</Text></Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { padding: gutter, paddingTop: 8, gap: 20 },
  hero: { padding: 24, gap: 6, marginTop: -4 },
  heroLabel: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.ink, opacity: 0.6 },
  close: { position: 'absolute', top: 0, right: 0, width: 32, height: 32, borderRadius: radius.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  title: { fontFamily: fonts.semibold, fontSize: fs.heading, lineHeight: 27, letterSpacing: -0.5, color: colors.ink },
  mantra: { fontFamily: fonts.medium, fontSize: fs.small, color: colors.muted, textAlign: 'center' },
  perk: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  tick: { width: 24, height: 24, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  tl: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 20 },
  tlRow: { flexDirection: 'row', gap: 16 },
  tlDot: { width: 16, height: 16, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.faint, backgroundColor: colors.card, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  was: { textDecorationLine: 'line-through', color: colors.faint },
  prime: { flex: 1, paddingHorizontal: gutter, paddingTop: 40, gap: 16 },
  primeTitle: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink, textAlign: 'center' },
  primeSub: { fontFamily: fonts.regular, fontSize: fs.body, lineHeight: 23, color: colors.muted, textAlign: 'center', paddingHorizontal: 8 },
  primeArt: { alignItems: 'center', gap: 4 },
  bellWrap: { marginTop: 32, alignItems: 'center', gap: 24 },
  bell: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center' },
  bellText: { fontFamily: fonts.semibold, fontSize: fs.number, color: colors.ink, letterSpacing: -1.6 },
  notif: { alignSelf: 'stretch', borderRadius: radius.md, padding: 16, backgroundColor: colors.system, gap: 4 },
  notifApp: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 0.4, color: colors.muted },
  notifText: { fontFamily: fonts.medium, fontSize: fs.small, lineHeight: 20, color: colors.ink },
  tlLine: { flex: 1, width: 2, backgroundColor: colors.line, marginTop: 4 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.card, backgroundColor: colors.card },
  planOn: { borderColor: colors.ink, backgroundColor: colors.card },
  radio: { width: 22, height: 22, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.faint },
  radioOn: { borderWidth: 7, borderColor: colors.ink },
  badge: { fontFamily: fonts.semibold, fontSize: fs.label, color: colors.ink, backgroundColor: okio.pink, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  per: { fontFamily: fonts.semibold, fontSize: fs.body, color: colors.ink },
  unit: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted },
  foot: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 4, gap: 8 },
  fine: { fontFamily: fonts.regular, fontSize: fs.caption, color: colors.muted, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
  link: { fontFamily: fonts.medium, fontSize: fs.caption, color: colors.faint },
});
