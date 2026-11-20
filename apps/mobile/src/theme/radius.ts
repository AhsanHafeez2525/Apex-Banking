export const radius = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 22,
  pill: 9999,
} as const;

export type RadiusToken = keyof typeof radius;
