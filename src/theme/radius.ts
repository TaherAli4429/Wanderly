export const radius = {
  xs: 10,
  sm: 16,
  md: 24,
  lg: 32,
  full: 9999,
} as const;

export type RadiusKey = keyof typeof radius;
