import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';

export type BadgeVariant = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'error' | 'photo';
export type BadgeSize = 'sm' | 'md';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Badge({
  label,
  variant = 'neutral',
  size = 'md',
  dot = false,
  icon,
  style,
  accessibilityLabel,
}: BadgeProps) {
  const { colors, radius, spacing } = useAppTheme();

  const palette = (() => {
    switch (variant) {
      case 'primary':
        return {
          bg: colors.primarySoft,
          border: colors.primary,
          text: colors.primary,
        };
      case 'accent':
        return {
          bg: colors.accentSoft,
          border: colors.accent,
          text: colors.accentText,
        };
      case 'success':
        return {
          bg: colors.successSoft,
          border: colors.success,
          text: colors.success,
        };
      case 'warning':
        return {
          bg: colors.warningSoft,
          border: colors.warning,
          text: colors.warning,
        };
      case 'error':
        return {
          bg: colors.errorSoft,
          border: colors.error,
          text: colors.error,
        };
      case 'photo':
        return {
          bg: colors.overlay,
          border: 'rgba(250, 247, 242, 0.24)',
          text: colors.onPhoto,
        };
      case 'neutral':
      default:
        return {
          bg: colors.surfaceMuted,
          border: colors.border,
          text: colors.textSecondary,
        };
    }
  })();

  const isCompact = size === 'sm';

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderRadius: radius.full,
          paddingHorizontal: isCompact ? spacing.xs : spacing.sm,
          paddingVertical: isCompact ? 3 : 5,
        },
        style,
      ]}
    >
      {dot ? (
        <View
          style={[
            styles.dot,
            {
              backgroundColor: palette.text,
              borderRadius: radius.full,
              marginRight: spacing.xxs + 2,
            },
          ]}
        />
      ) : null}
      {icon ? <View style={{ marginRight: spacing.xxs + 2 }}>{icon}</View> : null}
      <AppText
        variant={isCompact ? 'caption' : 'label'}
        numberOfLines={1}
        style={{
          color: palette.text,
          fontSize: isCompact ? 11 : 11,
          lineHeight: 14,
          letterSpacing: isCompact ? 0.2 : 0.4,
        }}
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
  },
});
