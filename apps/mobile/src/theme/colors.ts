export const colors = {
  // Midnight Obsidian Canvas
  background: '#080D1A',
  canvasTop: '#0D1627',
  canvasBottom: '#060913',

  // Glass Card Surfaces
  card: 'rgba(20, 32, 54, 0.70)',
  cardElevated: 'rgba(28, 44, 74, 0.85)',
  cardInput: 'rgba(20, 32, 54, 0.85)',
  cardBorder: 'rgba(255, 255, 255, 0.08)',
  cardBorderElevated: 'rgba(255, 255, 255, 0.14)',
  cardBorderFocus: '#0284C7',

  // Typography & Content
  foreground: '#FFFFFF',
  textPrimary: '#FFFFFF',
  textSecondary: '#94A3B8',
  textTertiary: '#64748B',
  textMuted: '#475569',

  // Financial Accent Palette
  accentGold: '#F59E0B',
  accentGoldDark: '#D97706',
  accentGoldLight: 'rgba(245, 158, 11, 0.15)',
  accentCyan: '#38BDF8',
  accentCyanLight: 'rgba(56, 189, 248, 0.15)',
  accentBlue: '#0284C7',

  // Status & Semantic
  success: '#10B981',
  successLight: 'rgba(16, 185, 129, 0.15)',
  warning: '#FBBF24',
  warningLight: 'rgba(251, 191, 36, 0.15)',
  error: '#EF4444',
  errorLight: 'rgba(239, 68, 68, 0.15)',

  // Buttons & Interactions
  btnPrimaryText: '#090E17',
  btnDisabledBg: 'rgba(30, 41, 59, 0.80)',
  btnDisabledText: '#64748B',
} as const;

export type ColorToken = keyof typeof colors;
