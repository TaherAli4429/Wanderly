import { TextStyle } from 'react-native';

export const fontFamilies = {
  serifRegular: 'Fraunces_400Regular',
  serifSemiBold: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
  sansRegular: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
} as const;

export type TypographyVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bodyLg'
  | 'body'
  | 'bodySm'
  | 'label'
  | 'caption'
  | 'price'
  | 'button';

export const typography: Record<TypographyVariant, TextStyle> = {
  display: {
    fontFamily: fontFamilies.serifBold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.6,
  },
  h1: {
    fontFamily: fontFamilies.serifSemiBold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.4,
  },
  h2: {
    fontFamily: fontFamilies.serifSemiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.25,
  },
  h3: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.15,
  },
  bodyLg: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  body: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  bodySm: {
    fontFamily: fontFamilies.sansRegular,
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 0,
  },
  label: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  caption: {
    fontFamily: fontFamilies.sansMedium,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.2,
  },
  price: {
    fontFamily: fontFamilies.serifBold,
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },
  button: {
    fontFamily: fontFamilies.sansSemiBold,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.15,
  },
};
