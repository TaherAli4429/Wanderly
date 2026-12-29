import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  renderLabel?: () => React.ReactNode;
  error?: boolean;
  shakeTrigger?: number;
  accessibilityLabel?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  renderLabel,
  error = false,
  shakeTrigger = 0,
  accessibilityLabel,
}: CheckboxProps) {
  const { colors, radius, spacing, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const fillProgress = useSharedValue(checked ? 1 : 0);
  const checkProgress = useSharedValue(checked ? 1 : 0);
  const boxScale = useSharedValue(1);
  const rippleScale = useSharedValue(0.6);
  const rippleOpacity = useSharedValue(0);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      fillProgress.set(checked ? 1 : 0);
      checkProgress.set(checked ? 1 : 0);
      return;
    }

    fillProgress.set(withTiming(checked ? 1 : 0, { duration: motion.duration.fast }));
    checkProgress.set(withSpring(checked ? 1 : 0, motion.spring.snappy));
    if (checked) {
      boxScale.set(
        withSequence(
          withTiming(0.88, { duration: motion.duration.micro }),
          withSpring(1, motion.spring.bouncyLight)
        )
      );
      rippleScale.set(
        withSequence(
          withTiming(0.6, { duration: 0 }),
          withTiming(1.65, { duration: motion.duration.normal })
        )
      );
      rippleOpacity.set(
        withSequence(
          withTiming(0.45, { duration: 0 }),
          withTiming(0, { duration: motion.duration.normal })
        )
      );
    }
  }, [boxScale, checkProgress, checked, fillProgress, motion.duration.fast, motion.duration.micro, motion.duration.normal, motion.spring.bouncyLight, motion.spring.snappy, reducedMotion, rippleOpacity, rippleScale]);

  useEffect(() => {
    if (shakeTrigger > 0 && !reducedMotion) {
      shakeX.set(
        withSequence(
          withTiming(-6, { duration: 55 }),
          withTiming(6, { duration: 55 }),
          withTiming(-4, { duration: 50 }),
          withTiming(4, { duration: 50 }),
          withTiming(0, { duration: 45 })
        )
      );
      rippleScale.set(
        withSequence(
          withTiming(0.7, { duration: 0 }),
          withTiming(1.85, { duration: motion.duration.slow })
        )
      );
      rippleOpacity.set(
        withSequence(
          withTiming(0.7, { duration: 0 }),
          withTiming(0, { duration: motion.duration.slow })
        )
      );
    }
  }, [motion.duration.slow, reducedMotion, rippleOpacity, rippleScale, shakeTrigger, shakeX]);

  const rowAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const boxAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      fillProgress.value,
      [0, 1],
      [colors.surface, colors.primary]
    ),
    borderColor: error
      ? colors.accent
      : interpolateColor(fillProgress.value, [0, 1], [colors.borderStrong, colors.primary]),
    transform: [{ scale: boxScale.value }],
  }));

  const rippleAnimatedStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  const pathLength = 18;
  const checkAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: pathLength * (1 - checkProgress.value),
    strokeOpacity: checkProgress.value > 0.05 ? 1 : 0,
  }));

  const toggle = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    onChange(!checked);
  };

  return (
    <Animated.View style={[styles.row, rowAnimatedStyle]}>
      <Pressable
        onPress={toggle}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel ?? label ?? 'Checkbox'}
        accessibilityState={{ checked }}
        style={styles.touchBox}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.rippleRing,
            rippleAnimatedStyle,
            {
              borderColor: error ? colors.accent : colors.primary,
              backgroundColor: error ? colors.accentSoft : 'transparent',
              borderRadius: radius.full,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.box,
            boxAnimatedStyle,
            { borderRadius: radius.xs - 3 },
          ]}
        >
          <Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
            <AnimatedPath
              d="M3 7.4L5.7 10L11.2 4.2"
              stroke={colors.onPrimary}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={`${pathLength} ${pathLength}`}
              animatedProps={checkAnimatedProps}
            />
          </Svg>
        </Animated.View>
      </Pressable>

      {renderLabel ? (
        <View style={[styles.labelWrap, { marginLeft: spacing.xs }]}>
          {renderLabel()}
        </View>
      ) : label ? (
        <Pressable
          onPress={toggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          accessibilityLabel={accessibilityLabel ?? label}
          style={[styles.labelWrap, { marginLeft: spacing.xs }]}
        >
          <AppText variant="bodySm" color={checked ? 'primary' : 'secondary'}>
            {label}
          </AppText>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  touchBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -10,
    position: 'relative',
  },
  rippleRing: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderWidth: 1.5,
  },
  box: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    flex: 1,
    justifyContent: 'center',
  },
});
