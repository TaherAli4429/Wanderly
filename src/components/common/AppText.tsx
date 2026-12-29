import React from 'react';
import { Text, TextProps } from 'react-native';

import { useAppTheme } from '@/hooks/useAppTheme';
import { fontFamilies, TypographyVariant } from '@/theme';

export type TextColorRole =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'inverse'
  | 'brand'
  | 'accent'
  | 'error'
  | 'success'
  | 'warning'
  | 'onPhoto'
  | 'onPhotoMuted'
  | 'onPhotoAccent';

type LegacyAlias = 'bodySmall' | 'metadata';

interface AppTextProps extends TextProps {
  variant?: TypographyVariant | LegacyAlias;
  color?: TextColorRole;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
}

export function AppText({
  variant = 'body',
  color = 'primary',
  weight,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { colors, typography } = useAppTheme();

  const resolvedVariant: TypographyVariant =
    variant === 'bodySmall'
      ? 'bodySm'
      : variant === 'metadata'
        ? 'label'
        : variant;

  const weightOverride = (() => {
    switch (weight) {
      case 'regular':
        return { fontFamily: fontFamilies.sansRegular };
      case 'medium':
        return { fontFamily: fontFamilies.sansMedium };
      case 'semibold':
        return { fontFamily: fontFamilies.sansSemiBold };
      case 'bold':
        return { fontFamily: fontFamilies.serifBold };
      default:
        return undefined;
    }
  })();

  const colorValue = (() => {
    switch (color) {
      case 'secondary':
        return colors.textSecondary;
      case 'muted':
        return colors.textMuted;
      case 'inverse':
        return colors.textInverse;
      case 'brand':
        return colors.primary;
      case 'accent':
        return colors.accentText;
      case 'error':
        return colors.error;
      case 'success':
        return colors.success;
      case 'warning':
        return colors.warning;
      case 'onPhoto':
        return colors.onPhoto;
      case 'onPhotoMuted':
        return colors.onPhotoMuted;
      case 'onPhotoAccent':
        return colors.onPhotoAccent;
      case 'primary':
      default:
        return colors.textPrimary;
    }
  })();

  return (
    <Text
      style={[typography[resolvedVariant], { color: colorValue }, weightOverride, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}
