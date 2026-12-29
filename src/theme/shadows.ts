import { Platform, ViewStyle } from 'react-native';

export type ShadowLevel = 'none' | 'sm' | 'md' | 'lg' | 'xl';

const shadowTint = '#0B1B2B';

export const shadows: Record<ShadowLevel, ViewStyle> = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
      shadowColor: shadowTint,
    },
    default: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
  }) as ViewStyle,
  md: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: {
      elevation: 4,
      shadowColor: shadowTint,
    },
    default: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
  }) as ViewStyle,
  lg: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
    },
    android: {
      elevation: 7,
      shadowColor: shadowTint,
    },
    default: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
    },
  }) as ViewStyle,
  xl: Platform.select({
    ios: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 18 },
      shadowOpacity: 0.16,
      shadowRadius: 34,
    },
    android: {
      elevation: 11,
      shadowColor: shadowTint,
    },
    default: {
      shadowColor: shadowTint,
      shadowOffset: { width: 0, height: 18 },
      shadowOpacity: 0.16,
      shadowRadius: 34,
    },
  }) as ViewStyle,
};
