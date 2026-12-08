import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { RuleRow } from '@/components/arc';
import { HOW } from '@/components/measured';
import { ModePicker } from '@/components/ModePicker';
import { PrimaryButton, SectionHead } from '@/components/ui';
import { arcById } from '@/data/arcs';
import { dayNumber, todayIso } from '@/lib/arc-logic';
import { isPro, maxArcs, useArc, type Mode } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

export default function ArcDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const arc = arcById(String(id));
  const s = useArc();
  const [mode, setMode] = useState<Mode>('solo');
  const [confirm, setConfirm] = useState(false);
  if (!arc) return null;
  const pro = isPro(s.plan);
  const live = s.active?.arcId === arc.id || s.others.some((r) => r.active.arcId === arc.id);
  const running = (s.active ? 1 : 0) + s.others.length;
  const canStack = pro && running < maxArcs(s.plan);

  const go = (how: 'replace' | 'add') => {
    if ((arc.pro || mode !== 'solo') && !pro) {
      router.push({ pathname: '/paywall', params: { arc: arc.id, mode } });
      return;
    }
    if (how === 'add') s.addArc(arc.id, mode);
    else s.startArc(arc.id, mode);
    router.dismissAll();
    router.navigate('/');
  };
  const join = () => {
    if (s.active && !live && !confirm) {
      setConfirm(true);
      return;
    }
    go('replace');
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.body}>
      <View style={styles.tile}>
        <Text style={styles.tileNum}>{arc.days}</Text>
        <Text style={styles.tileSub}>days</Text>
      </View>
      <Text style={type.hero}>{arc.name}</Text>
      <Text style={[type.muted, { fontSize: 16, lineHeight: 22 }]}>{arc.blurb}</Text>
      <View style={{ marginTop: 10 }}>
        <SectionHead title="Every day" right={`${arc.rules.length} rules + mission`} />
        <View style={styles.list}>
          {arc.rules.map((r, i) => (
            <View key={r.title} style={i > 0 && styles.sep}>
              <RuleRow title={r.title} detail={[r.detail, HOW[r.verify.kind]].filter(Boolean).join(' · ')} on={false} />
            </View>
          ))}
          <View style={styles.sep}>
            <RuleRow title="Daily photo proof" detail="No proof, no day" on={false} />
          </View>
        </View>
      </View>
      {live ? (
        <PrimaryButton variant="ghost" label={s.active?.arcId === arc.id ? `You're on day ${dayNumber(arc, s.active.start, todayIso())}` : 'Running · switch to it on Today'} onPress={() => router.back()} />
      ) : (
        <>
          <ModePicker value={mode} onChange={setMode} pro={pro} />
          {s.active && canStack ? (
            <PrimaryButton label={`Run it next to ${arcById(s.active.arcId)?.name}`} onPress={() => go('add')} />
          ) : null}
          {s.active && !pro ? (
            <PrimaryButton variant="ghost" label="Run two arcs at once with Pro" onPress={() => router.push({ pathname: '/paywall', params: { arc: arc.id, mode } })} />
          ) : null}
          <PrimaryButton
            variant={s.active && canStack ? 'ghost' : 'dark'}
            label={confirm ? `Replace ${arcById(s.active!.arcId)?.name}? Tap again` : s.active ? `Replace ${arcById(s.active.arcId)?.name}` : arc.startsOn ? 'Join the January Arc' : 'Start day 1 today'}
            onPress={join}
          />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, paddingTop: 28, paddingBottom: 48, gap: 12 },
  tile: { width: 76, height: 76, borderRadius: 20, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  tileNum: { fontFamily: fonts.num, fontSize: 32, lineHeight: 34, color: colors.white },
  tileSub: { fontFamily: fonts.semibold, fontSize: 10, color: '#9B9B9B' },
  list: { backgroundColor: colors.card, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 2 },
  sep: { borderTopWidth: 1, borderTopColor: colors.line },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line },
  pro: { backgroundColor: colors.ink, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  proText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.white, letterSpacing: 0.4 },
});
