import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { arcById } from '@/data/arcs';
import { addDays, parse, todayIso } from '@/lib/arc-logic';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CheckIcon, CloseIcon } from '@/components/icons';
import { PrimaryButton, Screen, tap } from '@/components/ui';
import { purchase, type PlanId } from '@/lib/purchases';
import { useArc, type Mode } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

const PLANS: { id: PlanId; title: string; sub: string; price: string; trial: number; badge?: string }[] = [
  { id: 'yearly', title: 'Yearly', sub: '7 days free, then €2.50 a month', price: '€29.99', trial: 7, badge: 'Best value' },
  { id: 'monthly', title: 'Monthly', sub: '3 days free, cancel anytime', price: '€4.99', trial: 3 },
];
const PERKS = ['All 8 arcs, including 75 Hard and Monk Mode', 'Duo and squad streaks with nudges', 'Home screen and Lock Screen widgets', 'Arc Reveal cards for your story'];

export default function Paywall() {
  const params = useLocalSearchParams<{ arc?: string; mode?: Mode }>();
  const [plan, setPlanId] = useState<PlanId>('yearly');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const s = useArc();
  const p = PLANS.find((x) => x.id === plan)!;
  const fmt = (n: number) => parse(addDays(todayIso(), n)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const timeline = [
    ['Today', 'Every arc, squads and widgets unlock. Day 1 starts.'],
    [`Day ${p.trial - 1} · ${fmt(p.trial - 1)}`, "We'll remind you before your trial ends."],
    [`Day ${p.trial} · ${fmt(p.trial)}`, `You're charged ${p.price}. Cancel before and you pay nothing.`],
  ];

  const free = () => {
    tap();
    if (params.arc) {
      const a = arcById(params.arc);
      s.startArc(a && !a.pro ? a.id : '75soft', 'solo');
    }
    router.dismissAll();
    router.replace('/');
  };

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
    if (params.arc) s.startArc(params.arc, params.mode ?? 'solo');
    router.dismissAll();
    router.replace('/');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.close}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.closeBtn}>
          <CloseIcon />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={type.hero}>Lock in for real</Text>
        <Text style={[type.muted, { fontSize: 16, lineHeight: 22 }]}>Every arc, duos and squads, widgets and the Arc Reveal.</Text>
        <View style={{ gap: 12, marginVertical: 8 }}>
          {PERKS.map((p) => (
            <View key={p} style={styles.perk}>
              <CheckIcon size={18} color={colors.ink} />
              <Text style={type.bodyStrong}>{p}</Text>
            </View>
          ))}
        </View>
        <View style={styles.tl}>
          {timeline.map(([t, d], i) => (
            <View key={t} style={styles.tlRow}>
              <View style={{ alignItems: 'center' }}>
                <View style={[styles.tlDot, i === 0 && { backgroundColor: colors.fire, borderColor: colors.fire }]} />
                {i < timeline.length - 1 ? <View style={styles.tlLine} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: i < timeline.length - 1 ? 14 : 0 }}>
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
        <Pressable onPress={free} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={[type.bodyStrong, { color: colors.muted }]}>Continue with the free plan</Text>
        </Pressable>
        <Text style={[type.muted, { textAlign: 'center', fontSize: 12 }]}>No payment now. Cancel anytime in your App Store settings.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  close: { alignItems: 'flex-end', paddingHorizontal: 16, paddingTop: 4 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 20, gap: 10 },
  perk: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line },
  badge: { backgroundColor: colors.ink, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.white },
  tl: { backgroundColor: colors.card, borderRadius: 24, padding: 18, marginVertical: 6 },
  tlRow: { flexDirection: 'row', gap: 14 },
  tlDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.card, marginTop: 4 },
  tlLine: { flex: 1, width: 2, backgroundColor: colors.line, marginTop: 4 },
  price: { fontFamily: fonts.num, fontSize: 22, color: colors.ink },
  foot: { padding: 20, paddingTop: 8, gap: 8 },
});
