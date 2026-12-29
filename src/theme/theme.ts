import { darkColors, lightColors, ThemeColors } from './colors';
import { iconTokens } from './icons';
import { motion } from './motion';
import { radius } from './radius';
import { shadows } from './shadows';
import { componentSizing, spacing } from './spacing';
import { typography } from './typography';

export interface AppTheme {
  colors: ThemeColors;
  typography: typeof typography;
  spacing: typeof spacing;
  sizing: typeof componentSizing;
  radius: typeof radius;
  shadows: typeof shadows;
  icons: typeof iconTokens;
  motion: typeof motion;
  isDark: boolean;
}

export const lightTheme: AppTheme = {
  colors: lightColors,
  typography,
  spacing,
  sizing: componentSizing,
  radius,
  shadows,
  icons: iconTokens,
  motion,
  isDark: false,
};

export const darkTheme: AppTheme = {
  colors: darkColors,
  typography,
  spacing,
  sizing: componentSizing,
  radius,
  shadows,
  icons: iconTokens,
  motion,
  isDark: true,
};
