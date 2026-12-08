/**
 * Okio design tokens. A white, black and grey base; colour comes from each person's Okio (lib/accent.ts:
 * every app is tinted with its owner's mascot palette) and from the flame of the streak.
 * Spacing is on a 4-point grid (multiples of 8 for layout, 4 for fine steps).
 */
export const colors = {
  bg: '#FFFFFF',
  card: '#F4F4F4',
  cardDeep: '#EDEDED',
  ink: '#0A0A0A',
  inkSoft: '#1C1C1C',
  muted: '#6E6E6E',
  faint: '#A6A6A6',
  line: '#E6E6E6',
  white: '#FFFFFF',
  fire: '#FF5B1F',
  danger: '#D93636',
} as const;

export const fonts = {
  /** Geist everywhere, like Okio: semibold with tight tracking for titles and numbers. */
  display: 'Geist_600SemiBold',
  displayHeavy: 'Geist_700Bold',
  num: 'Geist_600SemiBold',
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
} as const;

export const radius = { sm: 12, md: 16, lg: 24, xl: 32, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, x3: 32, x4: 40, x5: 48 } as const;
/** Side padding of every screen. */
export const gutter = 20;

export const type = {
  hero: { fontFamily: fonts.semibold, fontSize: 34, lineHeight: 37, letterSpacing: -1.4, color: colors.ink },
  title: { fontFamily: fonts.semibold, fontSize: 32, lineHeight: 36, letterSpacing: -1.1, color: colors.ink },
  h2: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26, letterSpacing: -0.7, color: colors.ink },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.ink },
  bodyStrong: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.ink },
  muted: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.muted },
  label: { fontFamily: fonts.medium, fontSize: 13, letterSpacing: 0.2, color: colors.muted },
  bigNum: { fontFamily: fonts.num, fontSize: 72, lineHeight: 72, letterSpacing: -2, color: colors.ink },
} as const;

/** Soft, wide shadow used on floating elements (dock, phone-like cards). */
export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.12,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 10 },
  elevation: 6,
} as const;
