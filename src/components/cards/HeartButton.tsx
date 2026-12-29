import * as Haptics from 'expo-haptics';
import { Heart } from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface HeartButtonProps {
  saved: boolean;
  onToggle: () => void;
  destinationName: string;
  size?: 'sm' | 'md';
  translucent?: boolean;
}

function HeartButtonComponent({
  saved,
  onToggle,
  destinationName,
  size = 'md',
  translucent = true,
}: HeartButtonProps) {
  const { colors, radius, shadows, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const heartScale = useSharedValue(1);
  const pulseScale = useSharedValue(0.6);
  const pulseOpacity = useSharedValue(0);
  const burstProgress = useSharedValue(0);
  const burstOpacity = useSharedValue(0);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScale.value }],
  }));

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  const p1Style = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [
      { translateX: -14 * burstProgress.value },
      { translateY: -14 * burstProgress.value },
      { scale: 1 - burstProgress.value * 0.4 },
    ],
  }));

  const p2Style = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [
      { translateX: 14 * burstProgress.value },
      { translateY: -14 * burstProgress.value },
      { scale: 1 - burstProgress.value * 0.4 },
    ],
  }));

  const p3Style = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [
      { translateX: -14 * burstProgress.value },
      { translateY: 14 * burstProgress.value },
      { scale: 1 - burstProgress.value * 0.4 },
    ],
  }));

  const p4Style = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [
      { translateX: 14 * burstProgress.value },
      { translateY: 14 * burstProgress.value },
      { scale: 1 - burstProgress.value * 0.4 },
    ],
  }));

  const handlePress = () => {
    const nextSaved = !saved;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(
        nextSaved ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light
      );
    }
    if (!reducedMotion) {
      heartScale.set(
        withSequence(
          withTiming(0.76, { duration: motion.duration.micro }),
          withSpring(nextSaved ? 1.26 : 1.05, motion.spring.bouncyLight),
          withSpring(1, motion.spring.snappy)
        )
      );
      if (nextSaved) {
        pulseScale.set(
          withSequence(
            withTiming(0.6, { duration: 0 }),
            withTiming(1.65, { duration: motion.duration.slow })
          )
        );
        pulseOpacity.set(
          withSequence(
            withTiming(0.6, { duration: 0 }),
            withTiming(0, { duration: motion.duration.slow })
          )
        );
        burstProgress.set(
          withSequence(
            withTiming(0, { duration: 0 }),
            withTiming(1, { duration: motion.duration.slow, easing: motion.easing.decelerate })
          )
        );
        burstOpacity.set(
          withSequence(
            withTiming(0.95, { duration: 0 }),
            withTiming(0, { duration: motion.duration.slow })
          )
        );
      }
    }
    onToggle();
  };

  const buttonDim = size === 'sm' ? 40 : 44;
  const iconSize = size === 'sm' ? icons.sizes.sm : icons.sizes.md;

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={
        saved
          ? `Remove ${destinationName} from saved places`
          : `Save ${destinationName} to wishlist`
      }
      accessibilityState={{ selected: saved }}
      style={[
        styles.button,
        !translucent && shadows.sm,
        {
          width: buttonDim,
          height: buttonDim,
          borderRadius: radius.full,
          backgroundColor: translucent ? 'rgba(250, 247, 242, 0.92)' : colors.surface,
          borderColor: translucent ? 'rgba(11, 27, 43, 0.08)' : colors.border,
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pulseRing,
          pulseAnimatedStyle,
          {
            borderColor: colors.accent,
            borderRadius: radius.full,
          },
        ]}
      />
      {[p1Style, p2Style, p3Style, p4Style].map((pStyle, i) => (
        <Animated.View
          key={i}
          pointerEvents="none"
          style={[
            styles.particle,
            pStyle,
            { backgroundColor: colors.accent, borderRadius: radius.full },
          ]}
        />
      ))}

      <Animated.View style={iconAnimatedStyle}>
        <Heart
          size={iconSize}
          color={saved ? colors.accent : colors.scrimDark}
          fill={saved ? colors.accent : 'transparent'}
          strokeWidth={icons.strokeWidth}
        />
      </Animated.View>
    </Pressable>
  );
}

export const HeartButton = React.memo(HeartButtonComponent);

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    position: 'relative',
  },
  pulseRing: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderWidth: 1.5,
  },
  particle: {
    position: 'absolute',
    width: 4,
    height: 4,
  },
});
