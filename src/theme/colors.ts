export const palette = {
  midnightNavy: '#0B1B2B',
  midnightDeep: '#07131E',
  navyElevated: '#112437',
  navySurface: '#172F46',
  warmIvory: '#FAF7F2',
  crispPaper: '#FFFFFF',
  softSand: '#F2ECE1',
  deepSand: '#E5DDD0',
  mutedTeal: '#146C78',
  mutedTealSoft: '#E2F0F2',
  brightTeal: '#4FB3BF',
  brightTealSoft: '#163540',
  coralFill: '#C24430',
  coralText: '#B93E29',
  coralSoft: '#FCEBE8',
  coralDark: '#F07B67',
  coralDarkSoft: '#3B2021',
  slateSecondary: '#3E4F60',
  slateMuted: '#526273',
  mistSecondary: '#B7C4D1',
  mistMuted: '#8FA0B2',
  successLight: '#166534',
  successLightBg: '#E7F5EC',
  successDark: '#34D399',
  successDarkBg: '#123328',
  warningLight: '#B45309',
  warningLightBg: '#FEF3C7',
  warningDark: '#FBBF24',
  warningDarkBg: '#362A13',
  errorLight: '#B92D2D',
  errorLightBg: '#FDECEC',
  errorDark: '#F87171',
  errorDarkBg: '#3A1A1D',
  goldStar: '#D98A16',
  goldStarDark: '#F5B041',
} as const;

export interface ThemeColors {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  surfaceSand: string;
  navyAnchor: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentText: string;
  accentSoft: string;
  onAccent: string;
  border: string;
  borderStrong: string;
  borderFocus: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  star: string;
  overlay: string;
  overlaySoft: string;
  onPhoto: string;
  onPhotoMuted: string;
  onPhotoAccent: string;
  scrimDark: string;
  shimmerBase: string;
  shimmerHighlight: string;
}

export const lightColors: ThemeColors = {
  mode: 'light',
  background: palette.crispPaper,
  surface: palette.crispPaper,
  surfaceRaised: palette.crispPaper,
  surfaceMuted: '#F5F6F8',
  surfaceSand: '#ECEEF2',
  navyAnchor: palette.midnightNavy,
  textPrimary: palette.midnightNavy,
  textSecondary: palette.slateSecondary,
  textMuted: palette.slateMuted,
  textInverse: palette.crispPaper,
  primary: palette.mutedTeal,
  primarySoft: palette.mutedTealSoft,
  onPrimary: palette.crispPaper,
  accent: palette.coralFill,
  accentText: palette.coralText,
  accentSoft: palette.coralSoft,
  onAccent: palette.crispPaper,
  border: '#E2E5E9',
  borderStrong: '#CBD2D9',
  borderFocus: palette.mutedTeal,
  success: palette.successLight,
  successSoft: palette.successLightBg,
  warning: palette.warningLight,
  warningSoft: palette.warningLightBg,
  error: palette.errorLight,
  errorSoft: palette.errorLightBg,
  star: palette.goldStar,
  overlay: 'rgba(11, 27, 43, 0.56)',
  overlaySoft: 'rgba(11, 27, 43, 0.28)',
  onPhoto: palette.warmIvory,
  onPhotoMuted: 'rgba(250, 247, 242, 0.86)',
  onPhotoAccent: '#F09D8C',
  scrimDark: palette.midnightDeep,
  shimmerBase: '#ECEEF2',
  shimmerHighlight: '#F7F8FA',
};

export const darkColors: ThemeColors = {
  mode: 'dark',
  background: palette.midnightDeep,
  surface: palette.navyElevated,
  surfaceRaised: palette.navySurface,
  surfaceMuted: '#15283C',
  surfaceSand: '#1D334A',
  navyAnchor: palette.midnightNavy,
  textPrimary: '#F5F1EA',
  textSecondary: palette.mistSecondary,
  textMuted: palette.mistMuted,
  textInverse: palette.midnightDeep,
  primary: palette.brightTeal,
  primarySoft: palette.brightTealSoft,
  onPrimary: palette.midnightDeep,
  accent: palette.coralDark,
  accentText: palette.coralDark,
  accentSoft: palette.coralDarkSoft,
  onAccent: palette.midnightDeep,
  border: '#233A52',
  borderStrong: '#334E6B',
  borderFocus: palette.brightTeal,
  success: palette.successDark,
  successSoft: palette.successDarkBg,
  warning: palette.warningDark,
  warningSoft: palette.warningDarkBg,
  error: palette.errorDark,
  errorSoft: palette.errorDarkBg,
  star: palette.goldStarDark,
  overlay: 'rgba(5, 11, 18, 0.72)',
  overlaySoft: 'rgba(5, 11, 18, 0.42)',
  onPhoto: palette.warmIvory,
  onPhotoMuted: 'rgba(250, 247, 242, 0.86)',
  onPhotoAccent: '#F09D8C',
  scrimDark: palette.midnightDeep,
  shimmerBase: '#16293D',
  shimmerHighlight: '#213954',
};
