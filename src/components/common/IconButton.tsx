import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface IconButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  children: React.ReactNode;
  variant?: 'surface' | 'translucent' | 'ghost';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function IconButton({
  onPress,
  accessibilityLabel,
  accessibilityHint,
  children,
  variant = 'surface',
  style,
  disabled = false,
}: IconButtonProps) {
  const { colors, radius, shadows, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bgStyle: ViewStyle = (() => {
    switch (variant) {
      case 'translucent':
        return {
          backgroundColor: 'rgba(11, 27, 43, 0.48)',
          borderWidth: 1,
          borderColor: 'rgba(250, 247, 242, 0.24)',
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
        };
      case 'surface':
      default:
        return {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          ...shadows.sm,
        };
    }
  })();

  return (
    <AnimatedPressable
      onPress={() => {
        if (Platform.OS !== 'web') {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onPress();
      }}
      disabled={disabled}
      hitSlop={4}
      onPressIn={() => {
        if (!reducedMotion && !disabled) {
          scale.set(withTiming(0.93, { duration: motion.duration.micro }));
        }
      }}
      onPressOut={() => {
        if (!reducedMotion) {
          scale.set(withSpring(1, motion.spring.snappy));
        }
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={[
        styles.base,
        { borderRadius: radius.full, opacity: disabled ? 0.5 : 1 },
        bgStyle,
        animatedStyle,
        style,
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}

export { X as CloseIcon };

const styles = StyleSheet.create({
  base: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
