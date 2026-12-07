import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Board } from '@/components/arc';
import { CheckIcon, FlameIcon } from '@/components/icons';
import { BackBar, PrimaryButton, Screen, SectionHead, success, tap } from '@/components/ui';
import { EMBERS, FREEZE_PRICE, THEMES } from '@/lib/progression';
import { useArc } from '@/store/arc';
import { colors, fonts, type } from '@/theme';

const PREVIEW = new Set(Array.from({ length: 20 }, (_, i) => i));

/**
 * Finch's model: the core is free, rewards are cosmetic. Embers come from every rule, mission, proof and quest;
 * they buy board themes and streak freezes. Nothing here can be bought with money.
 */
export default function Shop() {
  const s = useArc();
  const [msg, setMsg] = useState('');

  return (
    <Screen>
      <BackBar title="Shop" />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.balance}>
          <View>
            <Text style={type.label}>Your embers</Text>
            <Text style={styles.big}>{s.embers}</Text>
            <Text style={type.muted}>
              +{EMBERS.rule} a rule · +{EMBERS.mission} mission · +{EMBERS.proof} proof · +{EMBERS.lock} day locked · +{EMBERS.quest} quest
            </Text>
          </View>
          <FlameIcon size={48} />
        </View>
        {msg ? <Text style={[type.muted, { marginHorizontal: 4, color: colors.ink }]}>{msg}</Text> : null}

        <View>
          <SectionHead title="Board themes" right={`${s.themes.length}/${THEMES.length}`} />
          <View style={styles.grid}>
            {THEMES.map((th) => {
              const owned = s.themes.includes(th.id);
              const on = s.theme === th.id;
              return (
                <Pressable
                  key={th.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${th.name} theme`}
                  onPress={() => {
                    tap();
                    if (owned) {
                      s.selectTheme(th.id);
                      setMsg(`${th.name} is on your board.`);
                    } else if (s.buyTheme(th.id)) {
                      success();
                      setMsg(`${th.name} unlocked.`);
                    } else setMsg(`You need ${th.price - s.embers} more embers for ${th.name}.`);
                  }}
                  style={[styles.theme, on && { borderColor: colors.ink }]}
                >
                  <View style={styles.preview}>
                    <Board total={30} doneIdx={PREVIEW} todayIdx={20} todayDone={false} fill={th.fill} />
                  </View>
                  <View style={styles.themeFoot}>
                    <Text style={type.bodyStrong}>{th.name}</Text>
                    {on ? (
                      <View style={styles.on}>
                        <CheckIcon size={12} />
                      </View>
                    ) : owned ? (
                      <Text style={type.muted}>Owned</Text>
                    ) : (
                      <View style={styles.price}>
                        <FlameIcon size={12} />
                        <Text style={styles.priceText}>{th.price}</Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View>
          <SectionHead title="Protection" />
          <View style={styles.card}>
            <Text style={type.bodyStrong}>Streak freeze</Text>
            <Text style={[type.muted, { marginBottom: 12 }]}>Covers one missed day in a soft arc. You have {s.freezes}.</Text>
            <PrimaryButton
              label={`Buy for ${FREEZE_PRICE} embers`}
              disabled={s.embers < FREEZE_PRICE}
              onPress={() => {
                if (s.buyFreeze()) {
                  success();
                  setMsg('Streak freeze added.');
                }
              }}
            />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 20, paddingBottom: 60, gap: 20 },
  balance: { backgroundColor: colors.card, borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  big: { fontFamily: fonts.num, fontSize: 72, lineHeight: 74, letterSpacing: -2, color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  theme: { width: '48%', borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, overflow: 'hidden' },
  preview: { backgroundColor: colors.card, padding: 14 },
  themeFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  on: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  price: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  priceText: { fontFamily: fonts.num, fontSize: 16, color: colors.ink },
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 18 },
});
