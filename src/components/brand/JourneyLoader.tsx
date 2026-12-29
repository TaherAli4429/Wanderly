import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface JourneyLoaderProps {
  size?: number;
  color?: string;
  label?: string;
}

export function JourneyLoader({
  size = 24,
  color,
  label = 'Loading',
}: JourneyLoaderProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const rotation = useSharedValue(0);

  const strokeColor = color ?? colors.primary;

  useEffect(() => {
    if (reducedMotion) {
      rotation.set(0);
      return;
    }
    rotation.set(
      withRepeat(
        withTiming(360, {
          duration: 950,
          easing: Easing.linear,
        }),
        -1,
        false
      )
    );
  }, [reducedMotion, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View
      style={[styles.wrap, { width: size, height: size }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <Animated.View style={animatedStyle}>
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle
            cx="12"
            cy="12"
            r="9.5"
            stroke={strokeColor}
            strokeOpacity={0.22}
            strokeWidth={1.75}
          />
          <Circle
            cx="12"
            cy="12"
            r="9.5"
            stroke={strokeColor}
            strokeWidth={1.75}
            strokeDasharray="18 42"
            strokeLinecap="round"
          />
          <Circle cx="12" cy="2.5" r="1.75" fill={colors.accent} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
