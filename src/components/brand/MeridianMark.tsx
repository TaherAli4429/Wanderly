import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface MeridianMarkProps {
  size?: number;
  animated?: boolean;
  replayKey?: number;
  color?: string;
  accentColor?: string;
}

export function MeridianMark({
  size = 56,
  animated = false,
  replayKey = 0,
  color,
  accentColor,
}: MeridianMarkProps) {
  const { colors, motion, radius } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const strokeColor = color ?? colors.primary;
  const dotColor = accentColor ?? colors.accent;

  const arcProgress = useSharedValue(animated && !reducedMotion ? 0 : 1);
  const routeProgress = useSharedValue(animated && !reducedMotion ? 0 : 1);
  const dotScale = useSharedValue(animated && !reducedMotion ? 0 : 1);

  useEffect(() => {
    if (!animated || reducedMotion) {
      arcProgress.set(1);
      routeProgress.set(1);
      dotScale.set(1);
      return;
    }

    arcProgress.set(0);
    routeProgress.set(0);
    dotScale.set(0);

    arcProgress.set(
      withTiming(1, {
        duration: motion.duration.cinematic,
        easing: motion.easing.emphasized,
      })
    );
    routeProgress.set(
      withDelay(
        180,
        withTiming(1, {
          duration: motion.duration.slow,
          easing: motion.easing.emphasized,
        })
      )
    );
    dotScale.set(
      withDelay(
        380,
        withTiming(1, {
          duration: motion.duration.normal,
          easing: motion.easing.standard,
        })
      )
    );
  }, [
    animated,
    arcProgress,
    dotScale,
    motion.duration.cinematic,
    motion.duration.normal,
    motion.duration.slow,
    motion.easing.emphasized,
    motion.easing.standard,
    reducedMotion,
    replayKey,
    routeProgress,
  ]);

  const outerCircumference = 2 * Math.PI * 26;
  const routeLength = 52;

  const arcAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: outerCircumference * (1 - arcProgress.value),
  }));

  const routeAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: routeLength * (1 - routeProgress.value),
  }));

  const dotAnimatedStyle = useAnimatedStyle(() => ({
    opacity: dotScale.value,
    transform: [{ scale: dotScale.value }],
  }));

  return (
    <View
      style={[styles.container, { width: size, height: size }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Wanderly Meridian compass mark"
    >
      <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <AnimatedCircle
          cx="32"
          cy="32"
          r="26"
          stroke={strokeColor}
          strokeWidth={1.75}
          strokeDasharray={`${outerCircumference} ${outerCircumference}`}
          strokeLinecap="round"
          transform="rotate(-110 32 32)"
          animatedProps={arcAnimatedProps}
        />
        <AnimatedPath
          d="M16 42C24 38 28 24 46 19"
          stroke={strokeColor}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeDasharray={`${routeLength} ${routeLength}`}
          animatedProps={routeAnimatedProps}
        />
        <Path
          d="M32 11V16M32 48V53M11 32H16M48 32H53"
          stroke={strokeColor}
          strokeOpacity={0.45}
          strokeWidth={1.75}
          strokeLinecap="round"
        />
      </Svg>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.waypointDot,
          dotAnimatedStyle,
          {
            backgroundColor: dotColor,
            width: Math.max(7, size * 0.14),
            height: Math.max(7, size * 0.14),
            borderRadius: radius.full,
            top: size * 0.24,
            right: size * 0.22,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  waypointDot: {
    position: 'absolute',
  },
});
