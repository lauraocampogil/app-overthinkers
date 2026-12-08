import { ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { colors, fonts, fs, radius } from '@/theme';

import { tap } from './ui';

const ROW = 52;
const VISIBLE = 5;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const pad = (n: number) => String(n).padStart(2, '0');

/** Any time of day: two wheels (hours, minutes in steps of 5). Value is "HH:MM". */
export function TimePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, m] = value.split(':').map(Number);
  const minute = Math.round((m || 0) / 5) * 5 % 60;
  return (
    <View style={styles.wrap} accessibilityLabel={`Time ${value}`}>
      <View style={styles.band} pointerEvents="none" />
      <Wheel items={HOURS} value={h || 0} onChange={(v) => onChange(`${pad(v)}:${pad(minute)}`)} label="Hour" />
      <Text style={styles.colon}>:</Text>
      <Wheel items={MINUTES} value={minute} onChange={(v) => onChange(`${pad(h || 0)}:${pad(v)}`)} label="Minute" />
    </View>
  );
}

function Wheel({ items, value, onChange, label }: { items: number[]; value: number; onChange: (v: number) => void; label: string }) {
  const index = Math.max(0, items.indexOf(value));
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.min(items.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / ROW)));
    if (items[i] !== value) {
      tap();
      onChange(items[i]);
    }
  };
  return (
    <ScrollView
      contentOffset={{ x: 0, y: index * ROW }}
      style={styles.wheel}
      contentContainerStyle={{ paddingVertical: ((VISIBLE - 1) / 2) * ROW }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ROW}
      decelerationRate="fast"
      onMomentumScrollEnd={settle}
      onScrollEndDrag={(e) => { if (!e.nativeEvent.velocity?.y) settle(e); }}
      accessibilityLabel={label}
      nestedScrollEnabled
    >
      {items.map((n) => (
        <View key={n} style={styles.row}>
          <Text style={[styles.num, n === value && styles.numOn]}>{pad(n)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: ROW * VISIBLE, backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden' },
  band: { position: 'absolute', left: 16, right: 16, top: ROW * 2, height: ROW, borderRadius: radius.md, backgroundColor: colors.bg },
  wheel: { width: 88, height: ROW * VISIBLE, flexGrow: 0 },
  row: { height: ROW, alignItems: 'center', justifyContent: 'center' },
  num: { fontFamily: fonts.num, fontSize: fs.title, color: colors.faint },
  numOn: { color: colors.ink },
  colon: { fontFamily: fonts.num, fontSize: fs.title, color: colors.ink, marginHorizontal: 4 },
});
