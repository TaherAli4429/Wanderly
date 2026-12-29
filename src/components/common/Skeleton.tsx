import React, { useEffect } from 'react';
import { DimensionValue, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';

interface SkeletonBoxProps {
  width?: DimensionValue;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBox({
  width = '100%',
  height,
  borderRadius,
  style,
}: SkeletonBoxProps) {
  const { colors, radius } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      pulse.set(0.4);
      return;
    }
    pulse.set(
      withRepeat(
        withTiming(1, {
          duration: 1050,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true
      )
    );
  }, [pulse, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      pulse.value,
      [0, 1],
      [colors.shimmerBase, colors.shimmerHighlight]
    ),
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? radius.md,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function DestinationCardSkeleton({ width = 220 }: { width?: DimensionValue }) {
  const { colors, radius, spacing } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          width,
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderColor: colors.border,
          padding: spacing.sm,
        },
      ]}
    >
      <SkeletonBox height={148} borderRadius={radius.sm} />
      <SkeletonBox width="72%" height={18} borderRadius={radius.xs} style={{ marginTop: spacing.sm }} />
      <SkeletonBox width="48%" height={14} borderRadius={radius.xs} style={{ marginTop: spacing.xs }} />
      <View style={styles.rowBetween}>
        <SkeletonBox width={74} height={16} borderRadius={radius.xs} />
        <SkeletonBox width={36} height={16} borderRadius={radius.xs} />
      </View>
    </View>
  );
}

export function ListRowSkeleton() {
  const { colors, radius, spacing } = useAppTheme();
  return (
    <View
      style={[
        styles.listRow,
        {
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          borderColor: colors.border,
          padding: spacing.sm,
        },
      ]}
    >
      <SkeletonBox width={96} height={96} borderRadius={radius.sm} />
      <View style={{ flex: 1, marginLeft: spacing.sm, justifyContent: 'center' }}>
        <SkeletonBox width="65%" height={18} borderRadius={radius.xs} />
        <SkeletonBox width="45%" height={14} borderRadius={radius.xs} style={{ marginTop: spacing.xs }} />
        <SkeletonBox width="85%" height={14} borderRadius={radius.xs} style={{ marginTop: spacing.sm }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  listRow: {
    flexDirection: 'row',
    borderWidth: 1,
  },
});
