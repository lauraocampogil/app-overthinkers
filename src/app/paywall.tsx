import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CheckIcon, CloseIcon } from '@/components/icons';
import { PrimaryButton, Screen, tap } from '@/components/ui';
import { useAccent } from '@/lib/accent';
import { addDays, parse, todayIso } from '@/lib/dates';
import { purchase, type PlanId } from '@/lib/purchases';
import { useOkio } from '@/store/okio';
import { colors, fonts, type } from '@/theme';

const PLANS: { id: PlanId; title: string; sub: string; price: string; trial: number; badge?: string }[] = [
  { id: 'yearly', title: 'Yearly', sub: '7 days free, then €2.50 a month', price: '€29.99', trial: 7, badge: 'Best value' },
  { id: 'monthly', title: 'Monthly', sub: '3 days free, cancel anytime', price: '€6.99', trial: 3 },
];

/** Shown once, after the first evening ritual, and whenever she taps something Pro. Never blocks the free ritual. */
export default function Paywall() {
  const s = useOkio();
  const accent = useAccent();
  const [plan, setPlanId] = useState<PlanId>('yearly');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const p = PLANS.find((x) => x.id === plan)!;
  const her = s.ego.name || 'Her';
  const perks = [
    'All 4 methods: 369, 55×5, scripting and gratitude',
    `Up to 3 notes a day from ${her}`,
    `Listen to ${her}'s notes, read out loud`,
    `A weekly letter from ${her} (coming soon)`,
  ];
  const fmt = (n: number) => parse(addDays(todayIso(), n)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const timeline = [
    ['Today', 'Every method and every note unlocks.'],
    [`Day ${p.trial - 1} · ${fmt(p.trial - 1)}`, "We'll remind you before your trial ends."],
    [`Day ${p.trial} · ${fmt(p.trial)}`, `You're charged ${p.price}. Cancel before and you pay nothing.`],
  ];

  const buy = async () => {
    setBusy(true);
    setError('');
    const ok = await purchase(plan);
    setBusy(false);
    if (!ok) {
      setError('The purchase did not go through. You have not been charged.');
      return;
    }
    s.setPlan(plan);
    router.back();
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.close}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.closeBtn}>
          <CloseIcon />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={type.hero}>Hear more from {her}</Text>
        <Text style={[type.muted, { fontSize: 16, lineHeight: 22 }]}>Your free ritual stays free. Pro gives her more ways to show up.</Text>
        <View style={{ gap: 12, marginVertical: 8 }}>
          {perks.map((x) => (
            <View key={x} style={styles.perk}>
              <View style={[styles.tick, { backgroundColor: accent.accent }]}>
                <CheckIcon size={14} color={colors.white} />
              </View>
              <Text style={[type.bodyStrong, { flex: 1 }]}>{x}</Text>
            </View>
          ))}
        </View>
        <View style={styles.tl}>
          {timeline.map(([t, d], i) => (
            <View key={t} style={styles.tlRow}>
              <View style={{ alignItems: 'center' }}>
                <View style={[styles.tlDot, i === 0 && { backgroundColor: accent.accent, borderColor: accent.accent }]} />
                {i < timeline.length - 1 ? <View style={styles.tlLine} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: i < timeline.length - 1 ? 16 : 0 }}>
                <Text style={type.bodyStrong}>{t}</Text>
                <Text style={type.muted}>{d}</Text>
              </View>
            </View>
          ))}
        </View>
        {PLANS.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: plan === o.id }}
            onPress={() => {
              tap();
              setPlanId(o.id);
            }}
            style={[styles.plan, plan === o.id && { borderColor: colors.ink }]}
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[type.bodyStrong, { fontFamily: fonts.semibold }]}>{o.title}</Text>
                {o.badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{o.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={type.muted}>{o.sub}</Text>
            </View>
            <Text style={styles.price}>{o.price}</Text>
          </Pressable>
        ))}
        {error ? <Text style={[type.muted, { color: colors.danger }]}>{error}</Text> : null}
      </ScrollView>
      <View style={styles.foot}>
        <PrimaryButton label={busy ? 'One moment…' : `Start ${p.trial}-day free trial`} onPress={buy} disabled={busy} />
        <Pressable onPress={() => { tap(); router.back(); }} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={[type.bodyStrong, { color: colors.muted }]}>Continue free</Text>
        </Pressable>
        <Text style={[type.muted, { textAlign: 'center', fontSize: 12 }]}>No payment now. Cancel anytime in your App Store settings.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  close: { alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 4 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 20, gap: 12 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line },
  badge: { backgroundColor: colors.ink, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.white },
  tl: { backgroundColor: colors.card, borderRadius: 24, padding: 20, marginVertical: 8 },
  tlRow: { flexDirection: 'row', gap: 16 },
  tlDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.card, marginTop: 4 },
  tlLine: { flex: 1, width: 2, backgroundColor: colors.line, marginTop: 4 },
  price: { fontFamily: fonts.num, fontSize: 22, color: colors.ink },
  foot: { padding: 20, paddingTop: 8, gap: 8 },
});
