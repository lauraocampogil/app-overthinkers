/**
 * Okio design tokens. A light grey base with white cards, black for contrast, and Okio's colours as
 * bold SOLID blocks (violet, sky, pink, blue) with black text on them. No pale gradients.
 * Spacing is on a 4-point grid (multiples of 8 for layout, 4 for fine steps).
 */
export const colors = {
  /** Screen background: light grey, so white cards and colour blocks pop. */
  bg: '#F2F2F4',
  /** Cards, inputs and option rows. */
  card: '#FFFFFF',
  cardDeep: '#E7E7EB',
  ink: '#0A0A0A',
  inkSoft: '#1C1C1C',
  muted: '#6E6E6E',
  faint: '#A6A6A6',
  line: '#E3E3E8',
  white: '#FFFFFF',
  fire: '#FF5B1F',
  danger: '#D93636',
  /** iOS notification grey, for notification previews. */
  system: '#F2F2F7',
  /** Inactive tab icons on the black bar. */
  tabOff: '#7C7C80',
} as const;

/**
 * Okio's own colours, taken from the mascot, used as SOLID, saturated blocks with black text
 * (like the best wellness apps): violet is the hero, sky and pink the companions, blue for accents.
 */
export const okio = {
  sky: '#8ECDFF',
  blue: '#4D63F5',
  violet: '#9D8BFA',
  lilac: '#C9B8FF',
  pink: '#F8AEDF',
  deep: '#2B2F8C',
  mist: '#ECEBFF',
  /** Block colours in order, for goal cards and stacked records. */
  blocks: ['#9D8BFA', '#8ECDFF', '#F8AEDF', '#C9B8FF'] as const,
  /**
   * Every colour has a reason: violet = you and your mantra, lilac = manifesting, sky = acting (your
   * move), pink = closing the day (gratitude, signs).
   */
  role: { you: '#9D8BFA', manifest: '#C9B8FF', act: '#8ECDFF', close: '#F8AEDF' } as const,
  /** Each role's pattern: you = stars, manifest = rings, act = hatching, close = stars. */
  rolePattern: { '#9D8BFA': 'stars', '#C9B8FF': 'rings', '#8ECDFF': 'hatch', '#F8AEDF': 'stars' } as Record<string, 'stars' | 'rings' | 'hatch' | 'dots'>,
  /** Hero cards (mantra, paywall): deep enough for white text, soft at the edges. */
  hero: ['#86C9F0', '#5A72E8', '#8C7EF2', '#E3A9DE'] as const,
  /** Cards and tints. */
  soft: ['#EEF7FD', '#F0F1FE', '#F8F0FC'] as const,
  /** The aurora behind each screen: barely there, fades into white. */
  aurora: ['#E9F3FD', '#F1EEFD', '#FFFFFF'] as const,
} as const;

/**
 * Okio's night sky: the aura behind Okio (deep indigo with electric blue and violet glows). Okio's own
 * look, nothing like the pastel pink-lilac of other manifestation apps. Text on it is white.
 */
export const night = {
  base: ['#090A24', '#14134A', '#22267A'] as const,
  clouds: ['#3D5BFF', '#7B5CFF', '#2FA8FF', '#5B3FD9', '#1E2FB8'] as const,
  text: '#FFFFFF',
  soft: 'rgba(255,255,255,0.72)',
} as const;

/** Frosted glass over Okio's aura: sheets, cards and the input on the aura screens. */
export const glass = { sheet: 'rgba(255,255,255,0.62)', card: 'rgba(255,255,255,0.78)', blur: 50 } as const;

/** Text and fills on top of an Okio gradient. */
export const onGradient = { text: '#FFFFFF', soft: 'rgba(255,255,255,0.82)', glass: 'rgba(255,255,255,0.22)', panel: 'rgba(255,255,255,0.92)' } as const;

/**
 * The type scale: 8 sizes, no others (see DESIGN.md). Calm = generous line height; premium = tight
 * tracking on titles, wide tracking on small labels.
 */
export const fs = { label: 11, caption: 13, small: 15, body: 17, heading: 22, title: 28, display: 34, number: 48 } as const;

export const fonts = {
  /** Geist everywhere, like Okio: semibold with tight tracking for titles and numbers. */
  display: 'Geist_600SemiBold',
  displayHeavy: 'Geist_700Bold',
  num: 'Geist_600SemiBold',
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
} as const;

/** Four corner sizes plus pill (also used for circles). */
export const radius = { xs: 8, sm: 12, md: 20, lg: 28, pill: 999 } as const;
/** 4-point grid. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x5: 48 } as const;
/** Side padding of every screen. */
export const gutter = 20;

export const type = {
  hero: { fontFamily: fonts.semibold, fontSize: 34, lineHeight: 39, letterSpacing: -1.3, color: colors.ink },
  title: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 33, letterSpacing: -1, color: colors.ink },
  h2: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 27, letterSpacing: -0.6, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 25, color: colors.ink },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 24, color: colors.ink },
  muted: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted },
  label: { fontFamily: fonts.medium, fontSize: 13, letterSpacing: 0.1, color: colors.muted },
  /** Small caps label above a value ("YOUR MANTRA"). */
  overline: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' as const, color: colors.muted },
  bigNum: { fontFamily: fonts.num, fontSize: 48, lineHeight: 50, letterSpacing: -1.6, color: colors.ink },
} as const;

/** Soft, wide shadow used on floating elements (dock, phone-like cards). */
export const shadow = {
  shadowColor: '#2F3D9E',
  shadowOpacity: 0.1,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 12 },
  elevation: 6,
} as const;

/** Motion: slow and soft. Entrances fade up over 500ms; nothing bounces hard. */
export const motion = { enter: 500, quick: 250, breathe: 4200 } as const;
