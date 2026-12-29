import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { RadiusKey, ShadowLevel } from '@/theme';

interface BaseCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  radiusKey?: RadiusKey;
  elevation?: ShadowLevel;
  muted?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function BaseCard({
  children,
  onPress,
  radiusKey = 'md',
  elevation = 'sm',
  muted = false,
  style,
  accessibilityLabel,
  accessibilityHint,
}: BaseCardProps) {
  const { colors, radius, shadows, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);
  const pressOpacity = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: pressOpacity.value,
    transform: [{ scale: scale.value }],
  }));

  const surfaceStyle: ViewStyle = {
    backgroundColor: muted ? colors.surfaceMuted : colors.surface,
    borderRadius: radius[radiusKey],
    borderColor: colors.border,
    borderWidth: 1,
    ...(colors.mode === 'light' ? shadows[elevation] : shadows.none),
  };

  if (!onPress) {
    return <View style={[styles.base, surfaceStyle, style]}>{children}</View>;
  }

  return (
    <AnimatedPressable
      onPress={() => {
        if (Platform.OS !== 'web') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onPress();
      }}
      onPressIn={() => {
        if (!reducedMotion) {
          scale.set(withTiming(0.97, { duration: motion.duration.micro }));
          pressOpacity.set(withTiming(0.94, { duration: motion.duration.micro }));
        }
      }}
      onPressOut={() => {
        if (!reducedMotion) {
          scale.set(withSpring(1, motion.spring.snappy));
          pressOpacity.set(withTiming(1, { duration: motion.duration.fast }));
        }
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={[styles.base, surfaceStyle, animatedStyle, style]}
    >
      {children}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
