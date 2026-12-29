export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  s40: 40,
  s56: 56,
  huge: 72,
} as const;

export const componentSizing = {
  buttonHeight: {
    lg: 56,
    md: 48,
    sm: 40,
  },
  minTouchTarget: 44,
  inputHeight: 58,
  inputRadius: 16,
  tabBarHeight: 64,
} as const;

export type SpacingKey = keyof typeof spacing;
