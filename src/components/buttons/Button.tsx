import * as Haptics from 'expo-haptics';
import { AlertCircle, Check } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { JourneyLoader } from '@/components/brand/JourneyLoader';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonStatus = 'idle' | 'loading' | 'success' | 'error';
export type ButtonSize = 'lg' | 'md' | 'sm';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  status?: ButtonStatus;
  isLoading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  morphOnLoad?: boolean;
  shimmer?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  status = 'idle',
  isLoading = false,
  disabled = false,
  fullWidth = true,
  morphOnLoad = false,
  shimmer = false,
  leftIcon,
  rightIcon,
  style,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const { colors, radius, shadows, sizing, spacing, motion, icons } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const [measuredWidth, setMeasuredWidth] = useState(0);
  const scale = useSharedValue(1);
  const shakeX = useSharedValue(0);
  const morphProgress = useSharedValue(0);
  const shimmerProgress = useSharedValue(-1);

  const effectiveLoading = isLoading || status === 'loading';
  const isDisabled = disabled || effectiveLoading;
  const buttonHeight = sizing.buttonHeight[size];

  useEffect(() => {
    if (!morphOnLoad || reducedMotion) {
      morphProgress.set(0);
      return;
    }
    morphProgress.set(
      withTiming(effectiveLoading ? 1 : 0, {
        duration: motion.duration.normal,
        easing: motion.easing.standard,
      })
    );
  }, [effectiveLoading, morphOnLoad, morphProgress, motion.duration.normal, motion.easing.standard, reducedMotion]);

  useEffect(() => {
    if (status === 'error' && !reducedMotion) {
      shakeX.set(
        withSequence(
          withTiming(-7, { duration: 55 }),
          withTiming(7, { duration: 55 }),
          withTiming(-5, { duration: 50 }),
          withTiming(5, { duration: 50 }),
          withTiming(0, { duration: 45 })
        )
      );
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } else if (status === 'success' && Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [reducedMotion, shakeX, status]);

  useEffect(() => {
    if (!shimmer || reducedMotion || effectiveLoading || status !== 'idle') {
      shimmerProgress.set(-1);
      return;
    }
    shimmerProgress.set(
      withRepeat(
        withSequence(
          withTiming(1.4, { duration: 1500, easing: motion.easing.standard }),
          withTiming(-1, { duration: 0 }),
          withTiming(-1, { duration: 2200 })
        ),
        -1,
        false
      )
    );
  }, [effectiveLoading, motion.easing.standard, reducedMotion, shimmer, shimmerProgress, status]);

  const containerAnimatedStyle = useAnimatedStyle(() => {
    const transform = [{ scale: scale.value }, { translateX: shakeX.value }];
    if (morphOnLoad && measuredWidth > buttonHeight) {
      return {
        transform,
        width: interpolate(
          morphProgress.value,
          [0, 1],
          [measuredWidth, buttonHeight]
        ),
        borderRadius: interpolate(
          morphProgress.value,
          [0, 1],
          [radius.sm, buttonHeight / 2]
        ),
      };
    }
    return { transform };
  });

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: shimmer && !effectiveLoading && status === 'idle' ? 0.22 : 0,
    transform: [
      { translateX: interpolate(shimmerProgress.value, [-1, 1.4], [-140, 340]) },
      { skewX: '-18deg' },
    ],
  }));

  const palette = (() => {
    if (status === 'success') {
      return {
        bg: colors.success,
        border: colors.success,
        text: colors.textInverse,
        shadow: shadows.sm,
      };
    }
    if (status === 'error') {
      return {
        bg: colors.error,
        border: colors.error,
        text: colors.textInverse,
        shadow: shadows.sm,
      };
    }
    switch (variant) {
      case 'secondary':
        return {
          bg: colors.surfaceMuted,
          border: colors.border,
          text: colors.textPrimary,
          shadow: shadows.none,
        };
      case 'outline':
        return {
          bg: 'transparent',
          border: colors.borderStrong,
          text: colors.textPrimary,
          shadow: shadows.none,
        };
      case 'ghost':
        return {
          bg: 'transparent',
          border: 'transparent',
          text: colors.primary,
          shadow: shadows.none,
        };
      case 'destructive':
        return {
          bg: colors.error,
          border: colors.error,
          text: colors.textInverse,
          shadow: shadows.sm,
        };
      case 'primary':
      default:
        return {
          bg: colors.primary,
          border: colors.primary,
          text: colors.onPrimary,
          shadow: shadows.md,
        };
    }
  })();

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (!effectiveLoading && w > buttonHeight && measuredWidth === 0) {
      setMeasuredWidth(w);
    }
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.outerWrap,
        fullWidth ? styles.fullWidth : styles.inlineWidth,
      ]}
    >
      <AnimatedPressable
        onPress={() => {
          if (Platform.OS !== 'web') {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          onPress();
        }}
        disabled={isDisabled}
        hitSlop={size === 'sm' ? 4 : 0}
        onPressIn={() => {
          if (!reducedMotion && !isDisabled) {
            scale.set(withTiming(0.97, { duration: motion.duration.micro }));
          }
        }}
        onPressOut={() => {
          if (!reducedMotion) {
            scale.set(withSpring(1, motion.spring.snappy));
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: isDisabled, busy: effectiveLoading }}
        style={[
          styles.base,
          palette.shadow,
          {
            minHeight: buttonHeight,
            height: buttonHeight,
            backgroundColor: palette.bg,
            borderColor: palette.border,
            borderRadius: radius.sm,
            paddingHorizontal: effectiveLoading && morphOnLoad ? 0 : spacing.lg,
            opacity: disabled && !effectiveLoading ? 0.55 : 1,
            width: fullWidth ? '100%' : undefined,
          },
          containerAnimatedStyle,
          style,
        ]}
      >
        {/* Subtle Idle Shimmer Sweep */}
        {shimmer ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shimmerStripe,
              shimmerStyle,
              { backgroundColor: colors.textInverse },
            ]}
          />
        ) : null}

        <View style={styles.content}>
          {effectiveLoading ? (
            <View style={!morphOnLoad ? { marginRight: spacing.xs } : undefined}>
              <JourneyLoader size={20} color={palette.text} />
            </View>
          ) : status === 'success' ? (
            <View style={{ marginRight: spacing.xs }}>
              <Check size={icons.sizes.sm} color={palette.text} strokeWidth={icons.strokeWidth} />
            </View>
          ) : status === 'error' ? (
            <View style={{ marginRight: spacing.xs }}>
              <AlertCircle size={icons.sizes.sm} color={palette.text} strokeWidth={icons.strokeWidth} />
            </View>
          ) : leftIcon ? (
            <View style={{ marginRight: spacing.xs }}>{leftIcon}</View>
          ) : null}

          {!(effectiveLoading && morphOnLoad) ? (
            <AppText
              variant="button"
              numberOfLines={1}
              style={{ color: palette.text }}
            >
              {label}
            </AppText>
          ) : null}

          {!effectiveLoading && rightIcon ? (
            <View style={{ marginLeft: spacing.xs }}>{rightIcon}</View>
          ) : null}
        </View>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  inlineWidth: {
    alignSelf: 'flex-start',
  },
  base: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  shimmerStripe: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 48,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
