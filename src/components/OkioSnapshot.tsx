import type React from 'react';
import { File } from 'expo-file-system';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { Mascot, type MascotMood } from '@/components/Mascot';
import { useMascot } from '@/lib/mascot';
import { okioImages, setOkioImages, widgetDir } from '@/lib/widget';

const MOODS: MascotMood[] = ['calm', 'tired', 'happy'];
const SIZE = 240;

/**
 * Duolingo's trick: a widget can't run an animation, so we draw Okio's moods as still images and the widget
 * shows the right one at the right time. Rendered off-screen, captured to PNG, saved in the folder the widget
 * can read. Re-drawn only when Okio's colour or sparkles change.
 */
export function OkioSnapshot() {
  const okio = useMascot();
  const refs = useRef<Record<string, React.ComponentRef<typeof View> | null>>({});
  const key = `${okio.seed}:${Math.round(okio.earned * 40)}:${Math.round(okio.bond * 6)}`;

  useEffect(() => {
    const dir = widgetDir();
    if (!dir || okioImages().key === key) return;
    let cancelled = false;
    // Let the mascots draw a frame before capturing.
    const timer = setTimeout(async () => {
      try {
        const out: Record<string, string> = {};
        for (const mood of MOODS) {
          const view = refs.current[mood];
          if (!view || cancelled) return;
          const tmp = await captureRef(view, { format: 'png', result: 'tmpfile', width: SIZE, height: SIZE });
          const dest = new File(dir, `okio-${mood}.png`);
          await new File(tmp.startsWith('file://') ? tmp : `file://${tmp}`).copy(dest, { overwrite: true });
          out[mood] = dest.uri;
        }
        if (!cancelled) setOkioImages({ key, ...out });
      } catch (e) {
        console.warn('[widget] could not draw Okio', e);
      }
    }, 900);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key]);

  if (!widgetDir()) return null;
  // Colour as earned (not dimmed): the widget shows how lit Okio is in this arc.
  const color = Math.max(okio.earned, 0);
  return (
    <View style={styles.offscreen} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {MOODS.map((mood) => (
        <View key={mood} ref={(v) => void (refs.current[mood] = v)} collapsable={false} style={styles.cell}>
          <Mascot seed={okio.seed} size={SIZE} mood={mood} color={mood === 'happy' ? Math.max(color, 0.12) : color} bond={okio.bond} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  offscreen: { position: 'absolute', left: -10000, top: 0, flexDirection: 'row' },
  cell: { width: SIZE, height: SIZE, backgroundColor: 'transparent' },
});
