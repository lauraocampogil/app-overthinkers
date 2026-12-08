import { Button, Gauge, HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, gaugeStyle, lineLimit, monospacedDigit, strikethrough, tint, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

/**
 * Home-screen and Lock Screen widget, black and white like the app. Okio appears as a still image per mood
 * (calm, tired after 20:00, happy once locked in), swapped by the timeline: that is how Duolingo does it.
 * Small: today's ring, day N of the arc and the streak. Medium: the same plus today's rules, tickable (iOS 17+).
 * Runs in an isolated runtime: no hooks, no app imports. Everything comes in through props (see lib/widget.ts).
 */
export type WidgetRule = { i: number; title: string; done: boolean };
export type ArcWidgetProps = {
  arc: string;
  day: number;
  days: number;
  streak: number;
  rank: string;
  score: number;
  left: number;
  total: number;
  rules: WidgetRule[];
  /** File URI of Okio's still image for this moment (see components/OkioSnapshot). Empty until drawn. */
  okio: string;
  /** Happy Okio, shown as soon as the last rule is ticked on the widget. */
  okioDone: string;
};

const ArcWidget = (props: ArcWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const ink = dark ? '#FFFFFF' : '#0A0A0A';
  const muted = dark ? '#9A9A9A' : '#707070';
  const bg = dark ? '#0A0A0A' : '#FFFFFF';
  const progress = props.total ? (props.total - props.left) / props.total : 0;
  const label = props.left ? String(props.left) : '✓';
  const okio = props.left === 0 && props.arc ? props.okioDone || props.okio : props.okio;
  const face = (size: number) => <Image uiImage={okio} modifiers={[frame({ width: size, height: size })]} />;

  if (!props.arc) {
    return (
      <VStack spacing={6} modifiers={[containerBackground(bg, 'widget'), widgetURL('okio://note')]}>
        {okio ? face(70) : null}
        <Text modifiers={[font({ size: 15, weight: 'bold' }), foregroundStyle(ink)]}>Pick an arc</Text>
      </VStack>
    );
  }

  const ring = (size: number) => (
    <Gauge
      value={progress}
      modifiers={[gaugeStyle('circularCapacity'), tint(ink), frame({ width: size, height: size })]}
      currentValueLabel={<Text modifiers={[font({ size: size * 0.32, weight: 'bold' }), monospacedDigit()]}>{label}</Text>}
    />
  );

  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <Gauge
        value={progress}
        modifiers={[gaugeStyle('circularCapacity'), containerBackground('#00000000', 'widget'), widgetURL('okio://')]}
        currentValueLabel={<Text modifiers={[font({ size: 18, weight: 'bold' }), monospacedDigit()]}>{label}</Text>}
      />
    );
  }
  if (env.widgetFamily === 'accessoryInline') {
    return <Text modifiers={[containerBackground('#00000000', 'widget'), widgetURL('okio://')]}>{`Day ${props.day} · ${props.left ? `${props.left} left` : 'locked in'}`}</Text>;
  }
  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <HStack spacing={8} modifiers={[containerBackground('#00000000', 'widget'), widgetURL('okio://')]}>
        {ring(44)}
        <VStack alignment="leading" spacing={1}>
          <Text modifiers={[font({ size: 15, weight: 'bold' })]}>{`Day ${props.day}/${props.days}`}</Text>
          <Text modifiers={[font({ size: 12, weight: 'medium' }), lineLimit(1)]}>{`${props.streak} day streak · ${props.rank}`}</Text>
        </VStack>
      </HStack>
    );
  }

  const head = (
    <HStack>
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(muted), lineLimit(1)]}>{props.arc.toUpperCase()}</Text>
      <Spacer />
      <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle('#FF5B1F'), monospacedDigit()]}>{String(props.streak)}</Text>
    </HStack>
  );

  if (env.widgetFamily === 'systemSmall') {
    return (
      <VStack alignment="leading" spacing={6} modifiers={[containerBackground(bg, 'widget'), widgetURL('okio://')]}>
        {head}
        {okio ? (
          <HStack spacing={6}>
            {face(62)}
            <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(muted), lineLimit(2)]}>{props.left ? `${props.left} left` : 'Locked in'}</Text>
          </HStack>
        ) : (
          ring(62)
        )}
        <HStack spacing={2}>
          <Text modifiers={[font({ size: 28, weight: 'bold' }), foregroundStyle(ink), monospacedDigit()]}>{String(props.day)}</Text>
          <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(muted)]}>{`/${props.days}`}</Text>
        </HStack>
      </VStack>
    );
  }

  return (
    <HStack spacing={14} modifiers={[containerBackground(bg, 'widget'), widgetURL('okio://')]}>
      <VStack alignment="leading" spacing={6}>
        {okio ? face(70) : ring(70)}
        <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(ink)]}>{`Day ${props.day}/${props.days}`}</Text>
      </VStack>
      <VStack alignment="leading" spacing={6}>
        {head}
        {props.rules.slice(0, 4).map((r) => (
          <Button
            key={String(r.i)}
            target={`rule:${r.i}`}
            onPress={() => {
              const rules = props.rules.map((x) => (x.i === r.i ? { ...x, done: !x.done } : x));
              const delta = r.done ? 1 : -1;
              return { ...props, rules, left: Math.max(0, props.left + delta) };
            }}
          >
            <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(r.done ? muted : ink), strikethrough({ isActive: r.done, pattern: 'solid' }), lineLimit(1)]}>{r.title}</Text>
          </Button>
        ))}
      </VStack>
    </HStack>
  );
};

export default createWidget('ArcWidget', ArcWidget);
