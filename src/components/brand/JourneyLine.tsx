import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface JourneyLineProps {
  orientation?: 'horizontal' | 'vertical';
  steps?: number;
  activeStep?: number;
  label?: string;
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function JourneyLine({
  orientation = 'horizontal',
  steps = 1,
  activeStep = 0,
  label,
  animated = true,
  style,
}: JourneyLineProps) {
  const { colors, radius, spacing, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const progress = useSharedValue(animated && !reducedMotion ? 0 : 1);

  useEffect(() => {
    if (!animated || reducedMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: motion.duration.slow,
        easing: motion.easing.emphasized,
      })
    );
  }, [activeStep, animated, motion.duration.slow, motion.easing.emphasized, progress, reducedMotion]);

  const fillStyle = useAnimatedStyle(() =>
    orientation === 'horizontal'
      ? { transform: [{ scaleX: progress.value }] }
      : { transform: [{ scaleY: progress.value }] }
  );

  if (orientation === 'vertical') {
    const count = Math.max(steps, 2);
    return (
      <View style={[styles.verticalWrap, style]} accessible accessibilityRole="progressbar">
        {Array.from({ length: count }).map((_, idx) => {
          const isReached = idx <= activeStep;
          const isCurrent = idx === activeStep;
          return (
            <View key={idx} style={styles.verticalNodeWrap}>
              <View
                style={[
                  styles.waypoint,
                  {
                    width: isCurrent ? 12 : 8,
                    height: isCurrent ? 12 : 8,
                    borderRadius: radius.full,
                    borderColor: isReached ? colors.accent : colors.borderStrong,
                    backgroundColor: isCurrent ? colors.accent : colors.background,
                  },
                ]}
              />
              {idx < count - 1 ? (
                <View style={[styles.verticalTrack, { backgroundColor: colors.border }]}>
                  {idx < activeStep ? (
                    <Animated.View
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: colors.primary },
                        fillStyle,
                      ]}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={[styles.horizontalRow, { marginVertical: spacing.xs }, style]}>
      <View style={[styles.horizontalTrack, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[
            styles.horizontalFill,
            { backgroundColor: colors.primary },
            fillStyle,
          ]}
        />
      </View>

      {label ? (
        <AppText
          variant="label"
          color="muted"
          style={{ marginHorizontal: spacing.sm }}
        >
          {label}
        </AppText>
      ) : (
        <View
          style={[
            styles.centerWaypoint,
            {
              borderColor: colors.accent,
              backgroundColor: colors.background,
              borderRadius: radius.full,
              marginHorizontal: spacing.sm,
            },
          ]}
        />
      )}

      <View style={[styles.horizontalTrack, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[
            styles.horizontalFill,
            { backgroundColor: colors.primary },
            fillStyle,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  horizontalTrack: {
    flex: 1,
    height: 1,
    overflow: 'hidden',
  },
  horizontalFill: {
    height: 1.5,
    width: '100%',
  },
  centerWaypoint: {
    width: 8,
    height: 8,
    borderWidth: 1.75,
  },
  verticalWrap: {
    alignItems: 'center',
  },
  verticalNodeWrap: {
    alignItems: 'center',
  },
  waypoint: {
    borderWidth: 1.75,
  },
  verticalTrack: {
    width: 1.5,
    height: 22,
    marginVertical: 3,
    overflow: 'hidden',
  },
});
