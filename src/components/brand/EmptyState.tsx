import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '@/components/buttons/Button';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

export type EmptyStateVariant =
  | 'wishlist'
  | 'search'
  | 'trips'
  | 'notifications'
  | 'reviews'
  | 'error';

interface EmptyStateProps {
  variant: EmptyStateVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  variant,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { colors, spacing, radius, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const artScale = useSharedValue(reducedMotion ? 1 : 0.84);
  const artFloatY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    artScale.set(withSpring(1, motion.spring.bouncyLight));
    artFloatY.set(
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 1500, easing: motion.easing.standard }),
          withTiming(2, { duration: 1500, easing: motion.easing.standard })
        ),
        -1,
        true
      )
    );
  }, [artFloatY, artScale, motion.easing.standard, motion.spring.bouncyLight, reducedMotion]);

  const artAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: artScale.value }, { translateY: artFloatY.value }],
  }));

  const renderArtwork = () => {
    const stroke = colors.primary;
    const accent = colors.accent;
    const muted = colors.borderStrong;

    return (
      <Animated.View
        style={[
          styles.artBox,
          artAnimatedStyle,
          {
            backgroundColor: colors.surfaceMuted,
            borderRadius: radius.full,
            borderColor: colors.border,
          },
        ]}
      >
        <Svg width={72} height={72} viewBox="0 0 72 72" fill="none">
          <Circle cx="36" cy="36" r="28" stroke={muted} strokeWidth={1.25} strokeDasharray="3 4" />
          {variant === 'wishlist' && (
            <>
              <Path
                d="M36 50C36 50 20 39.5 20 29C20 24.4 23.6 21 28 21C31.1 21 33.8 22.8 36 25.5C38.2 22.8 40.9 21 44 21C48.4 21 52 24.4 52 29C52 39.5 36 50 36 50Z"
                stroke={stroke}
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Circle cx="50" cy="22" r="3" fill={accent} />
            </>
          )}
          {variant === 'search' && (
            <>
              <Circle cx="33" cy="33" r="12" stroke={stroke} strokeWidth={1.75} />
              <Path d="M42 42L51 51" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" />
              <Path d="M27 33C29.5 29.5 35 28 38.5 31" stroke={accent} strokeWidth={1.75} strokeLinecap="round" />
            </>
          )}
          {variant === 'trips' && (
            <>
              <Path
                d="M18 46C25 36 31 44 38 32C42 25 48 24 54 22"
                stroke={stroke}
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeDasharray="3 3"
              />
              <Circle cx="20" cy="45" r="3.5" fill={stroke} />
              <Circle cx="53" cy="22" r="4" fill={accent} />
            </>
          )}
          {variant === 'notifications' && (
            <>
              <Path
                d="M25 42V32C25 25.9 29.9 21 36 21C42.1 21 47 25.9 47 32V42L50 46H22L25 42Z"
                stroke={stroke}
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path d="M33 49C33.8 50.8 34.8 51.5 36 51.5C37.2 51.5 38.2 50.8 39 49" stroke={stroke} strokeWidth={1.75} strokeLinecap="round" />
              <Circle cx="47" cy="23" r="3.5" fill={accent} />
            </>
          )}
          {variant === 'reviews' && (
            <>
              <Path
                d="M21 24H51V44H33L25 50V44H21V24Z"
                stroke={stroke}
                strokeWidth={1.75}
                strokeLinejoin="round"
              />
              <Path d="M28 32H44M28 37H39" stroke={accent} strokeWidth={1.75} strokeLinecap="round" />
            </>
          )}
          {variant === 'error' && (
            <>
              <Circle cx="36" cy="36" r="15" stroke={colors.error} strokeWidth={1.75} />
              <Path d="M36 29V37" stroke={colors.error} strokeWidth={1.75} strokeLinecap="round" />
              <Circle cx="36" cy="42.5" r="1.4" fill={colors.error} />
            </>
          )}
        </Svg>
      </Animated.View>
    );
  };

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInDown.duration(motion.duration.normal)}
      style={[styles.container, { paddingHorizontal: spacing.xl, paddingVertical: spacing.xxl }]}
    >
      {renderArtwork()}
      <AppText
        variant="h2"
        style={[styles.title, { marginTop: spacing.md }]}
      >
        {title}
      </AppText>
      <AppText
        variant="bodySmall"
        color="secondary"
        style={[styles.description, { marginTop: spacing.xs }]}
      >
        {description}
      </AppText>
      {actionLabel && onAction ? (
        <View style={{ marginTop: spacing.lg, minWidth: 196 }}>
          <Button label={actionLabel} onPress={onAction} variant="primary" />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  artBox: {
    width: 108,
    height: 108,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    maxWidth: 300,
  },
});
