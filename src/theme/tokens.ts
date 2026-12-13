/**
 * Susi design tokens (spec Section 7). All visual values live here; no
 * scattered literals. Verify pairs against WCAG AA (4.5:1) — the palette
 * below meets it; report any new pair that does not.
 */
export const colors = {
  background: '#F6F7F5',
  surface: '#FFFFFF',
  text: '#14201F',
  textMuted: '#5B6663',

  primary: {
    bg: '#0F4C5C',
    text: '#FFFFFF',
  },
  secondary: {
    bg: '#E3EDEF',
    text: '#0F4C5C',
  },

  status: {
    paid: { text: '#176B45', bg: '#DCF5E7' },
    dueSoon: { text: '#8A5A00', bg: '#FEF3C7' },
    overdue: { text: '#B42318', bg: '#FEE4E2' },
    overdueHero: { bg: '#B42318', text: '#FFFFFF' },
    vacant: { text: '#4B5563', bg: '#E5E7EB' },
    upcoming: { text: '#4B5563', bg: '#FFFFFF', border: '#D1D5DB' },
  },
} as const;

/** 4px grid spacing scale. Screen padding is 20. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  screen: 20,
} as const;

export const typography = {
  font: { family: 'Inter', light: 400, semibold: 600, bold: 700, extrabold: 800 } as const,
  title: { fontSize: 26, fontWeight: '800', fontFamily: 'Inter_800' } as const,
  section: { fontSize: 16, fontWeight: '700', fontFamily: 'Inter_700' } as const,
  body: { fontSize: 15, fontWeight: '400', fontFamily: 'Inter_400' } as const,
  caption: { fontSize: 13, fontWeight: '400', fontFamily: 'Inter_400' } as const,
  heroNumber: { fontSize: 44, fontWeight: '800', fontFamily: 'Inter_800' } as const,
} as const;

export const radius = {
  card: 16,
  button: 12,
  pill: 999,
} as const;

/** Minimum touch target (spec Section 7 usability). */
export const MIN_TOUCH_TARGET = 48;
