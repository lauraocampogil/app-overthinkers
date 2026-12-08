/**
 * Okio design tokens. A white, black and grey base; colour comes from Okio itself: sky blue, blue, violet,
 * lilac and pink, used as soft gradients (see `okio` below). Same palette for everyone.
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

/** Okio's own colours, taken from the mascot: use them as gradients, never as flat pink. */
export const okio = {
  sky: '#A9E2F8',
  blue: '#4E6CE6',
  violet: '#8A79F3',
  lilac: '#C7A9F7',
  pink: '#F0B5E6',
  deep: '#2F3D9E',
  mist: '#F1F2FE',
  /** Hero gradient (bright) and a soft one for cards. */
  hero: ['#7FCBF2', '#4E6CE6', '#8A79F3', '#E7A6E1'] as const,
  soft: ['#EAF6FD', '#EEF0FE', '#F7EEFC'] as const,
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
