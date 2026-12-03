export interface ThemeColors {
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  accent: string;
  accentText: string;
  danger: string;
  highlightBg: string;
  heat: [string, string, string, string, string];
}

export const lightColors: ThemeColors = {
  background: '#FAFAFA',
  surface: '#FFFFFF',
  textPrimary: '#141414',
  textSecondary: '#4A4A4A',
  textMuted: '#888888',
  border: '#E2E2E2',
  accent: '#1F4E78',
  accentText: '#FFFFFF',
  danger: '#B3261E',
  highlightBg: '#F0F4F8',
  heat: ['#E9EDF1', '#BCD2E6', '#82A9CC', '#4A7DAA', '#1F4E78'],
};

export const darkColors: ThemeColors = {
  background: '#111111',
  surface: '#1A1A1A',
  textPrimary: '#F2F2F2',
  textSecondary: '#B5B5B5',
  textMuted: '#767676',
  border: '#2B2B2B',
  accent: '#6BA4D9',
  accentText: '#111111',
  danger: '#F28B82',
  highlightBg: '#1C252E',
  heat: ['#202020', '#1F3446', '#2D5880', '#4A82B5', '#6BA4D9'],
};

export const typography = {
  title: {
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 24,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 21,
  },
  bodyStrong: {
    fontSize: 15,
    fontWeight: '600' as const,
    lineHeight: 21,
  },
  small: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  minTouchTarget: 44,
};

export const radius = {
  /** Card grandi (heatmap, sezioni, blocchi esercizio) */
  card: 16,
  /** Righe/card di lista */
  row: 14,
  /** Input, pulsanti, chip */
  control: 12,
  /** Angoli superiori dei bottom sheet */
  sheet: 20,
};
