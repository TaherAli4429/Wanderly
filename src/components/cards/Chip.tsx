import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: React.ReactNode;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function ChipComponent({ label, selected, onPress, icon }: ChipProps) {
  const { colors, radius, spacing, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);
  const selectedProgress = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      selectedProgress.set(selected ? 1 : 0);
      return;
    }
    selectedProgress.set(
      withTiming(selected ? 1 : 0, {
        duration: motion.duration.fast,
        easing: motion.easing.standard,
      })
    );
  }, [motion.duration.fast, motion.easing.standard, reducedMotion, selected, selectedProgress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      [colors.surface, colors.navyAnchor]
    ),
    borderColor: interpolateColor(
      selectedProgress.value,
      [0, 1],
      [colors.border, colors.navyAnchor]
    ),
  }));

  return (
    <AnimatedPressable
      onPress={() => {
        if (Platform.OS !== 'web') {
          void Haptics.selectionAsync();
        }
        onPress();
      }}
      hitSlop={4}
      onPressIn={() => {
        if (!reducedMotion) {
          scale.set(withTiming(0.95, { duration: motion.duration.micro }));
        }
      }}
      onPressOut={() => {
        if (!reducedMotion) {
          scale.set(withSpring(1, motion.spring.snappy));
        }
      }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label} filter`}
      style={[
        styles.chip,
        {
          borderRadius: radius.full,
          paddingHorizontal: spacing.md,
        },
        animatedStyle,
      ]}
    >
      {icon ? <View style={{ marginRight: spacing.xs }}>{icon}</View> : null}
      <AppText
        variant="bodySm"
        weight={selected ? 'semibold' : 'medium'}
        numberOfLines={1}
        style={{
          color: selected ? colors.onPhoto : colors.textPrimary,
        }}
      >
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

export const Chip = React.memo(ChipComponent);

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
