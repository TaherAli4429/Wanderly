import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface StaggerViewProps {
  children: React.ReactNode;
  index?: number;
  delayStepMs?: number;
  baseDelayMs?: number;
  style?: StyleProp<ViewStyle>;
}

export function StaggerView({
  children,
  index = 0,
  delayStepMs = 65,
  baseDelayMs = 0,
  style,
}: StaggerViewProps) {
  const { motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const delay = baseDelayMs + Math.min(index, 8) * delayStepMs;

  return (
    <Animated.View
      entering={
        reducedMotion
          ? undefined
          : FadeInDown.delay(delay)
              .duration(motion.duration.slow)
              .springify()
              .damping(motion.spring.gentle.damping)
              .stiffness(motion.spring.gentle.stiffness)
      }
      style={style}
    >
      {children}
    </Animated.View>
  );
}
