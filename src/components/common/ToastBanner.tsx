import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutUp,
} from 'react-native-reanimated';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

export type ToastType = 'success' | 'error' | 'info';

interface ToastBannerProps {
  visible: boolean;
  message: string;
  type?: ToastType;
  onDismiss: () => void;
  durationMs?: number;
}

export function ToastBanner({
  visible,
  message,
  type = 'info',
  onDismiss,
  durationMs = 3400,
}: ToastBannerProps) {
  const { colors, radius, shadows, spacing, icons } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  useEffect(() => {
    if (!visible || durationMs <= 0) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [durationMs, message, onDismiss, visible]);

  if (!visible) return null;

  const paletteMap = {
    success: {
      bg: colors.successSoft,
      border: colors.success,
      text: colors.success,
      Icon: CheckCircle2,
    },
    error: {
      bg: colors.errorSoft,
      border: colors.error,
      text: colors.error,
      Icon: AlertCircle,
    },
    info: {
      bg: colors.primarySoft,
      border: colors.primary,
      text: colors.primary,
      Icon: Info,
    },
  } as const;

  const current = paletteMap[type];
  const Icon = current.Icon;

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInUp.duration(220)}
      exiting={reducedMotion ? undefined : FadeOutUp.duration(180)}
      style={[
        styles.container,
        shadows.md,
        {
          backgroundColor: current.bg,
          borderColor: current.border,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
        },
      ]}
      accessible
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Icon size={icons.sizes.md} color={current.text} strokeWidth={icons.strokeWidth} />
      <View style={[styles.textWrap, { marginHorizontal: spacing.sm }]}>
        <AppText variant="bodySm" weight="semibold" style={{ color: colors.textPrimary }}>
          {message}
        </AppText>
      </View>
      <Pressable
        onPress={onDismiss}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification banner"
        style={styles.closeBtn}
      >
        <X size={icons.sizes.sm} color={colors.textSecondary} strokeWidth={icons.strokeWidth} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  textWrap: {
    flex: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
