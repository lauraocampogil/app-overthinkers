import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { ArcMark } from '@/components/icons';
import { BackBar, Screen } from '@/components/ui';
import { arcById } from '@/data/arcs';
import { dayNumber, missionFor, todayIso } from '@/lib/arc-logic';
import { useArc } from '@/store/arc';
import { colors, type } from '@/theme';

/**
 * The itch: every notification speaks to the feeling (the squad is waiting, the streak is at risk),
 * never "we miss you". Scheduling lives in lib/notify.
 */
export default function Notifications() {
  const s = useArc();
  const arc = s.active ? arcById(s.active.arcId)! : arcById('75soft')!;
  const n = s.active ? dayNumber(arc, s.active.start, todayIso()) : 1;
  const pending = s.squad?.members.find((m) => !m.doneToday)?.name;
  const items: { key: keyof typeof s.notif; time: string; title: string; text: string }[] = [
    { key: 'mission', time: '07:00', title: 'Mission', text: `Today's mission just dropped: ${missionFor(arc, n).replace(/\.$/, '')}.` },
    { key: 'squad', time: 'When it happens', title: 'Squad', text: 'Inès just posted her proof. 2 of 4 locked in.' },
    { key: 'risk', time: '21:00', title: 'Streak at risk', text: `3 hours left. ${pending ? `${pending} and you are` : 'You are'} the last ones. Don't be the reason it resets.` },
    { key: 'morning', time: '07:30', title: `Day ${n + 1}`, text: `Yesterday is on the board. Day ${n + 1} starts now.` },
  ];
  return (
    <Screen>
      <BackBar title="Notifications" />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[type.muted, { fontSize: 15, marginHorizontal: 4 }]}>ArcMode only pings you when it matters to your arc.</Text>
        {items.map((it) => (
          <View key={it.key} style={styles.card}>
            <View style={styles.preview}>
              <ArcMark size={36} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={type.bodyStrong}>{it.title}</Text>
                  <Text style={type.muted}>{it.time}</Text>
                </View>
                <Text style={[type.body, { fontSize: 14, lineHeight: 19 }]}>{it.text}</Text>
              </View>
            </View>
            <View style={styles.toggle}>
              <Text style={type.muted}>{s.notif[it.key] ? 'On' : 'Off'}</Text>
              <Switch value={s.notif[it.key]} onValueChange={() => s.toggleNotif(it.key)} trackColor={{ true: colors.ink, false: colors.line }} accessibilityLabel={`${it.title} notifications`} />
            </View>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 60, gap: 10 },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 14, gap: 10 },
  preview: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
});
