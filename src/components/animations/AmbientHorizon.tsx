import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface AmbientHorizonProps {
  active?: boolean;
}

export function AmbientHorizon({ active = true }: AmbientHorizonProps) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const driftX = useSharedValue(0);
  const driftY = useSharedValue(0);

  useEffect(() => {
    if (!active || reducedMotion) {
      driftX.set(0);
      driftY.set(0);
      return;
    }
    driftX.set(
      withRepeat(
        withTiming(18, {
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true
      )
    );
    driftY.set(
      withRepeat(
        withTiming(-12, {
          duration: 4600,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true
      )
    );
  }, [active, driftX, driftY, reducedMotion]);

  const primaryOrbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: driftX.value }, { translateY: driftY.value }],
  }));

  const secondaryOrbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -driftX.value * 0.8 }, { translateY: -driftY.value * 0.8 }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          styles.orbTop,
          primaryOrbStyle,
          { backgroundColor: colors.primary, opacity: 0.14 },
        ]}
      />
      <Animated.View
        style={[
          styles.orbBottom,
          secondaryOrbStyle,
          { backgroundColor: colors.accent, opacity: 0.12 },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orbTop: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 240,
    height: 240,
    borderRadius: 9999,
  },
  orbBottom: {
    position: 'absolute',
    bottom: 60,
    left: -50,
    width: 200,
    height: 200,
    borderRadius: 9999,
  },
});
