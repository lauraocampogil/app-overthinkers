import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DuoIcon, UserIcon, UsersIcon } from '@/components/icons';
import { tap } from '@/components/ui';
import type { Mode } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

const MODES: { key: Mode; title: string; sub: string; Icon: typeof UserIcon }[] = [
  { key: 'solo', title: 'Solo', sub: 'Just me. My rules, my streak.', Icon: UserIcon },
  { key: 'duo', title: 'Duo', sub: 'One partner keeps me honest.', Icon: DuoIcon },
  { key: 'squad', title: 'Squad', sub: 'Up to 6. One shared streak.', Icon: UsersIcon },
];

export function ModePicker({ value, onChange, pro }: { value: Mode; onChange: (m: Mode) => void; pro: boolean }) {
  return (
    <View style={{ gap: 8 }}>
      {MODES.map(({ key, title, sub, Icon }) => (
        <Pressable
          key={key}
          accessibilityRole="radio"
          accessibilityState={{ selected: value === key }}
          onPress={() => {
            tap();
            onChange(key);
          }}
          style={[styles.mode, value === key && { borderColor: colors.ink }]}
        >
          <Icon />
          <View style={{ flex: 1 }}>
            <Text style={type.bodyStrong}>
              {title}
              {key !== 'solo' && !pro ? '  ' : ''}
            </Text>
            <Text style={type.muted}>{sub}</Text>
          </View>
          {key !== 'solo' && !pro ? (
            <View style={styles.pro}>
              <Text style={styles.proText}>PRO</Text>
            </View>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}


const styles = StyleSheet.create({
  mode: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 70, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line },
  pro: { backgroundColor: colors.ink, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  proText: { fontFamily: fonts.semibold, fontSize: 10, color: colors.white, letterSpacing: 0.4 },
});
