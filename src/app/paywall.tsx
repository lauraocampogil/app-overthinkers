import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OkioGradient } from '@/components/goal';
import { CheckIcon, CloseIcon } from '@/components/icons';
import { Mascot } from '@/components/Mascot';
import { PrimaryButton, tap } from '@/components/ui';
import { activeGoals } from '@/data/manifest';
import { addDays, parse, todayIso } from '@/lib/dates';
import { askPermission } from '@/lib/notifications';
import { useMascot } from '@/lib/mascot';
import { purchase, restore, type PlanId } from '@/lib/purchases';
import { useOkio } from '@/store/okio';
import { colors, fonts, gutter, okio, type } from '@/theme';

/**
 * Built from what the top-grossing subscription apps share (Cal AI, Blinkist, Calm, Duolingo, Lose It!):
 * 1. Two priming screens before the price: "try it free" and "we'll remind you before it ends"
 *    (Blinkist's honest trial: more trial starts, far fewer complaints; it also earns the notification opt-in).
 * 2. The paywall: a headline that uses what the person told us, the trial timeline with Today already
 *    ticked, two plan cards with yearly pre-selected and the monthly price crossed out, "No payment due now".
 * No free-trial toggle: App Review rejects it since February 2026. The trial is on yearly only.
 * Soft by default ("Continue with Free"); set ALLOW_FREE to false to test a hard paywall, which
 * converts about 5x more installs to paid in RevenueCat's 2026 data.
 */
const ALLOW_FREE = true;

const PLANS: { id: PlanId; title: string; price: string; was?: string; per: string; trial: number; badge?: string }[] = [
  { id: 'yearly', title: 'Yearly', price: '€29.99 a year', was: '€83.88', per: '€0.58 / week', trial: 7, badge: 'SAVE 64%' },
  { id: 'monthly', title: 'Monthly', price: '€6.99 a month', per: '€1.62 / week', trial: 0 },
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
  const perks = [
    ['Unlimited goals', 'Manifest every area of your life, not just one or two.'],
    ['Listen to your morning note', 'Your future self’s note, read out loud while you get ready.'],
    ['369 and 55×5', 'The methods everyone talks about, with tap-to-repeat.'],
    ['Up to 3 reminders a day', 'Morning, midday and evening, with your goals in them.'],
  ];
  const trial = PLANS[0].trial;
  const timeline = [
    ['Today', 'Everything unlocks. Your plan starts.'],
    [`Day ${trial - 2} · ${fmt(trial - 2)}`, 'We send you a reminder.'],
    [`Day ${trial} · ${fmt(trial)}`, `Trial ends: ${PLANS[0].price}. Cancel anytime before.`],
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
    if (!ok) return setError('The purchase did not go through. You have not been charged.');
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
              <Text style={styles.primeTitle}>We want you to try Okio for free.</Text>
              <Text style={styles.primeSub}>So “{goal || 'your goal'}” starts to feel real, one morning at a time.</Text>
              <OkioGradient style={styles.primeArt}>
                <Mascot seed={m.seed} size={170} mood="happy" color={0.9} bond={0.6} />
                {s.mantra ? <Text style={styles.mantra}>{s.mantra}</Text> : null}
              </OkioGradient>
            </>
          ) : (
            <>
              <Text style={styles.primeTitle}>We’ll remind you before your free trial ends.</Text>
              <Text style={styles.primeSub}>No surprises. You decide on day {trial - 2}, with a reminder, before anything is charged.</Text>
              <View style={styles.bellWrap}>
                <OkioGradient style={styles.bell}><Text style={styles.bellText}>{trial - 2}</Text></OkioGradient>
                <View style={styles.notif}>
                  <Text style={styles.notifApp}>OKIO · in {trial - 2} days</Text>
                  <Text style={styles.notifText}>Your free trial ends in 2 days. Keep going or cancel, it’s your call.</Text>
                </View>
              </View>
            </>
          )}
        </Animated.View>
        <View style={styles.foot}>
          <PrimaryButton
            label={first ? 'Try for €0.00' : 'Continue for free'}
            onPress={async () => {
              tap();
              if (!first) await askPermission();
              setPage(page + 1);
            }}
          />
          <Text style={styles.fine}>{first ? 'No payment due now' : 'Turn on notifications to get the reminder'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <OkioGradient style={styles.hero}>
          {ALLOW_FREE ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => { tap(); leave(); }} style={styles.close} hitSlop={8}>
              <CloseIcon size={14} color={colors.white} />
            </Pressable>
          ) : null}
          <Mascot seed={m.seed} size={84} mood="happy" color={0.9} bond={0.6} />
          <Text style={styles.title}>{HEADLINE[reason](goal)}</Text>
          {s.mantra ? <Text style={styles.mantra}>{s.mantra}</Text> : null}
        </OkioGradient>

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
                  <Text style={[type.muted, { fontSize: 14 }]}>
                    {o.was ? <Text style={styles.was}>{o.was} </Text> : null}
                    {o.trial ? `${o.trial} days free, then ${o.price}` : o.price}
                  </Text>
                </View>
                <Text style={styles.per}>{o.per}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.tl}>
          {timeline.map(([t, d], i) => (
            <View key={t} style={styles.tlRow}>
              <View style={{ alignItems: 'center' }}>
                <View style={[styles.tlDot, i === 0 && { backgroundColor: okio.blue, borderColor: okio.blue }]}>{i === 0 ? <CheckIcon size={9} color={colors.white} /> : null}</View>
                {i < timeline.length - 1 ? <View style={styles.tlLine} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: i < timeline.length - 1 ? 16 : 0 }}>
                <Text style={type.bodyStrong}>{t}</Text>
                <Text style={[type.muted, { fontSize: 14 }]}>{d}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ gap: 14 }}>
          {perks.map(([t, d]) => (
            <View key={t} style={styles.perk}>
              <View style={styles.tick}><CheckIcon size={13} color={colors.white} /></View>
              <View style={{ flex: 1 }}>
                <Text style={type.bodyStrong}>{t}</Text>
                <Text style={[type.muted, { fontSize: 14 }]}>{d}</Text>
              </View>
            </View>
          ))}
        </View>

        {error ? <Text style={[type.muted, { color: colors.danger }]}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.foot}>
        <PrimaryButton label={busy ? 'One moment…' : p.trial ? `Start my ${p.trial}-day free trial` : 'Continue'} onPress={buy} disabled={busy} />
        <Text style={styles.fine}>{p.trial ? '✓ No payment due now · Cancel anytime' : 'Cancel anytime in your App Store settings'}</Text>
        {ALLOW_FREE ? (
          <Pressable onPress={() => { tap(); leave(); }} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Text style={[type.bodyStrong, { color: colors.muted, fontSize: 15 }]}>Continue with Free</Text>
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
  hero: { borderRadius: 32, padding: 20, paddingTop: 20, alignItems: 'center', gap: 6 },
  close: { position: 'absolute', top: 14, right: 14, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 28, letterSpacing: -0.8, color: colors.white, textAlign: 'center', paddingHorizontal: 16 },
  mantra: { fontFamily: fonts.medium, fontSize: 15, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  perk: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: okio.blue, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tl: { backgroundColor: colors.card, borderRadius: 24, padding: 20 },
  tlRow: { flexDirection: 'row', gap: 16 },
  tlDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: colors.faint, backgroundColor: colors.card, marginTop: 3, alignItems: 'center', justifyContent: 'center' },
  was: { textDecorationLine: 'line-through', color: colors.faint },
  prime: { flex: 1, paddingHorizontal: gutter, paddingTop: 40, gap: 16 },
  primeTitle: { fontFamily: fonts.semibold, fontSize: 32, lineHeight: 36, letterSpacing: -1.2, color: colors.ink, textAlign: 'center' },
  primeSub: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: 'center', paddingHorizontal: 8 },
  primeArt: { marginTop: 16, borderRadius: 36, paddingVertical: 32, alignItems: 'center', gap: 12 },
  bellWrap: { marginTop: 32, alignItems: 'center', gap: 24 },
  bell: { width: 120, height: 120, borderRadius: 60, alignItems: 'center', justifyContent: 'center' },
  bellText: { fontFamily: fonts.semibold, fontSize: 48, color: colors.white, letterSpacing: -2 },
  notif: { alignSelf: 'stretch', borderRadius: 20, padding: 14, backgroundColor: '#F2F2F7', gap: 4 },
  notifApp: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.4, color: colors.muted },
  notifText: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.ink },
  tlLine: { flex: 1, width: 2, backgroundColor: colors.line, marginTop: 4 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line },
  planOn: { borderColor: okio.blue, borderWidth: 2, backgroundColor: okio.mist },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.faint },
  radioOn: { borderWidth: 7, borderColor: okio.blue },
  badge: { fontFamily: fonts.semibold, fontSize: 11, color: colors.white, backgroundColor: okio.violet, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  per: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  foot: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 4, gap: 6 },
  fine: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
  link: { fontFamily: fonts.medium, fontSize: 12, color: colors.faint },
});
