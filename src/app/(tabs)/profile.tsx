import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlobBlock } from '@/components/blob';
import { MantraPicker } from '@/components/goal';
import { Mascot } from '@/components/Mascot';
import { TimePicker } from '@/components/TimePicker';
import { Chip, tap } from '@/components/ui';
import { activeGoals } from '@/data/manifest';
import { LANGS, useT, type Key } from '@/i18n';
import { todayIso } from '@/lib/dates';
import { sendCalm } from '@/lib/calm';
import { useMascot } from '@/lib/mascot';
import { askPermission } from '@/lib/notifications';
import { pickAvatar } from '@/lib/proof';
import { journalStats, worryStats } from '@/lib/ritual';
import { isPro, useOkio } from '@/store/okio';
import { colors, fonts, fs, gutter, okio, radius, type } from '@/theme';

type When = 'morning' | 'evening' | 'both';

/** You: your Okio and what you've built, your mantra, when your page is, language, plan. */
export default function You() {
  const t = useT();
  const s = useOkio();
  const m = useMascot();
  const pro = isPro(s.plan);
  const [editMantra, setEditMantra] = useState(false);
  const [open, setOpen] = useState<'morning' | 'evening' | null>(null);
  const w = worryStats(s.worries);
  const stats = journalStats(s.entries, todayIso());

  const setWhen = async (when: When) => {
    tap();
    s.setJournalTime(when);
    // The reminder follows the page. Free: one a day; Pro: morning and evening.
    const r = { ...s.reminders };
    r.morning = { ...r.morning, on: when !== 'evening' };
    r.evening = { ...r.evening, on: when === 'evening' || (when === 'both' && pro) };
    await askPermission();
    s.setReminders(r);
  };
  const slots = (s.journalTime === 'both' ? ['morning', 'evening'] : [s.journalTime]) as ('morning' | 'evening')[];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Pressable accessibilityRole="button" onPress={async () => { tap(); const uri = await pickAvatar('library'); if (uri) s.setAvatar(uri); }}>
            {s.avatar ? <Image source={{ uri: s.avatar }} style={styles.avatar} /> : <View style={[styles.avatar, styles.avatarEmpty]}><Text style={styles.initial}>{(s.name || '·')[0].toUpperCase()}</Text></View>}
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{s.name}</Text>
            <Text style={type.muted}>{t('you.level', { n: m.level })}</Text>
          </View>
        </View>

        <View>
          <View style={{ alignItems: 'flex-end', marginBottom: -12, zIndex: 9 }}>
            <Mascot seed={m.seed} size={104} mood={m.mood} color={Math.max(0.5, m.color)} bond={m.bond} />
          </View>
          {[
            { n: m.days, label: t('rec.days'), bg: okio.role.you },
            { n: w.didnt, label: t('rec.didnt'), bg: okio.role.close },
            { n: stats.pages, label: t('rec.pages'), bg: okio.role.manifest },
            { n: s.goals.filter((g) => g.achievedAt).length, label: t('rec.goals'), bg: okio.role.act },
          ].map((r, i) => (
            <BlobBlock key={r.label} color={r.bg} seed={i * 3 + 2} style={[styles.record, { marginTop: i ? -16 : 0, zIndex: i }]}>
              <Text style={styles.recordNum}>{r.n}</Text>
              <Text style={styles.recordLabel}>{r.label}</Text>
            </BlobBlock>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.h2}>{t('you.mantra')}</Text>
            <Pressable onPress={() => { tap(); setEditMantra(!editMantra); }} hitSlop={8}><Text style={styles.link}>{editMantra ? t('common.done') : t('goal.edit')}</Text></Pressable>
          </View>
          {editMantra ? <MantraPicker area={activeGoals(s.goals)[0]?.area} value={s.mantra} onChange={s.setMantra} /> : <Text style={styles.mantra}>{s.mantra}</Text>}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>{t('you.page')}</Text>
          <View style={styles.wrap}>
            {(['evening', 'morning', 'both'] as When[]).map((x) => (
              <Chip key={x} label={t(`choice.${x}` as Key)} on={s.journalTime === x} onPress={() => void setWhen(x)} />
            ))}
          </View>
          {slots.map((slot) => {
            const r = s.reminders[slot];
            const locked = slot === 'evening' && s.journalTime === 'both' && !pro;
            return (
              <View key={slot} style={styles.remind}>
                <Pressable style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => r.on && setOpen(open === slot ? null : slot)}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.bodyStrong}>{t('you.reminder')} · {t(slot === 'morning' ? 'page.morning' : 'page.evening')}</Text>
                    <Text style={[type.muted, { fontSize: fs.small }]}>{r.on ? r.time : '—'}</Text>
                  </View>
                  {locked ? (
                    <Pressable onPress={() => router.push({ pathname: '/paywall', params: { from: 'reminders' } })}><Text style={styles.pro}>{t('common.pro')}</Text></Pressable>
                  ) : (
                    <Switch value={r.on} trackColor={{ true: colors.ink, false: colors.line }} onValueChange={async (on) => { if (on) await askPermission(); s.setReminders({ ...s.reminders, [slot]: { ...r, on } }); }} />
                  )}
                </Pressable>
                {open === slot && r.on ? (
                  <View style={{ marginTop: 12 }}>
                    <TimePicker value={r.time} onChange={(v) => s.setReminders({ ...s.reminders, [slot]: { on: true, time: v } })} />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>{t('you.sounds')}</Text>
          <View style={styles.remind}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[type.bodyStrong, { flex: 1 }]}>{t('you.voice')}</Text>
              <Switch value={s.voice} trackColor={{ true: colors.ink, false: colors.line }} onValueChange={s.setVoice} />
            </View>
          </View>
          <View style={styles.remind}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[type.bodyStrong, { flex: 1 }]}>{t('you.sound')}</Text>
              <Switch value={s.sound} trackColor={{ true: colors.ink, false: colors.line }} onValueChange={s.setSound} />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>{t('you.language')}</Text>
          <View style={styles.wrap}>
            <Chip label={t('you.langAuto')} on={s.lang === null} onPress={() => s.setLang(null)} />
            {LANGS.map((l) => <Chip key={l.id} label={l.name} on={s.lang === l.id} onPress={() => s.setLang(l.id)} />)}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.h2}>{t('you.affirm')}</Text>
          <View style={styles.seg}>
            {[false, true].map((b) => (
              <Pressable key={String(b)} accessibilityRole="tab" accessibilityState={{ selected: s.bold === b }} onPress={() => { tap(); s.setBold(b); }} style={[styles.segBtn, s.bold === b && styles.segOn]}>
                <Text style={[styles.segText, s.bold === b && { color: colors.ink }]}>{b ? t('you.bold') : t('you.believable')}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable accessibilityRole="button" onPress={() => { tap(); if (!pro) router.push({ pathname: '/paywall', params: { from: 'goals' } }); }} style={styles.planCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.label, { color: colors.faint }]}>{t('you.plan')}</Text>
            <Text style={styles.planText}>{t(`plan.${s.plan}` as Key)}</Text>
          </View>
          {!pro ? <View style={styles.planBtn}><Text style={styles.planBtnText}>{t('you.tryPro')}</Text></View> : null}
        </Pressable>

        <Pressable accessibilityRole="button" onPress={() => { tap(); void sendCalm(s.name); }} style={styles.calm}>
          <Text style={type.bodyStrong}>{t('you.calm')}</Text>
        </Pressable>

        <Text style={[type.muted, { fontSize: fs.caption, lineHeight: 18 }]}>{t('you.disclaimer')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert(t('you.deleteQ'), t('you.deleteBody'), [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('you.deleteYes'), style: 'destructive', onPress: () => { s.reset(); router.replace('/onboarding'); } },
            ])
          }
        >
          <Text style={[type.bodyStrong, { color: colors.danger }]}>{t('you.delete')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: gutter, paddingTop: 24, paddingBottom: 140, gap: 36 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: { width: 64, height: 64, borderRadius: radius.pill },
  avatarEmpty: { backgroundColor: okio.pink, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.semibold, fontSize: fs.heading, color: colors.ink },
  name: { fontFamily: fonts.semibold, fontSize: fs.title, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  record: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 84, paddingHorizontal: 20, paddingTop: 4 },
  recordNum: { fontFamily: fonts.num, fontSize: fs.number, lineHeight: 52, letterSpacing: -1.6, color: colors.ink, minWidth: 64 },
  recordLabel: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, flex: 1 },
  section: { gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h2: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.7, color: colors.ink },
  link: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink, textDecorationLine: 'underline' },
  mantra: { fontFamily: fonts.semibold, fontSize: fs.heading, letterSpacing: -0.5, color: colors.white, backgroundColor: colors.ink, padding: 20, borderRadius: radius.md, overflow: 'hidden' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  remind: { padding: 16, borderRadius: radius.md, backgroundColor: colors.card },
  seg: { flexDirection: 'row', backgroundColor: colors.cardDeep, borderRadius: radius.pill, padding: 4 },
  segBtn: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.white },
  segText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.muted },
  pro: { fontFamily: fonts.semibold, fontSize: fs.label, letterSpacing: 0.4, color: colors.white, backgroundColor: okio.violet, borderRadius: radius.xs, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  planCard: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.lg, padding: 20, backgroundColor: colors.ink },
  planText: { fontFamily: fonts.semibold, fontSize: fs.heading, color: colors.white },
  planBtn: { height: 40, paddingHorizontal: 16, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: colors.white },
  planBtnText: { fontFamily: fonts.semibold, fontSize: fs.small, color: colors.ink },
  calm: { alignItems: 'center', justifyContent: 'center', height: 56, borderRadius: radius.pill, backgroundColor: colors.card },
});
