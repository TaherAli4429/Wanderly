import { Calendar, CloudSun, Droplets, Wind } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedNumber } from '@/components/animations/AnimatedNumber';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { WeatherInfo } from '@/types';
import { useResponsive } from '@/utils/responsive';

interface WeatherSeasonGridProps {
  weather: WeatherInfo;
  bestTimeToVisit: string;
}

export function WeatherSeasonGrid({
  weather,
  bestTimeToVisit,
}: WeatherSeasonGridProps) {
  const { colors, spacing, icons, motion } = useAppTheme();
  const { isCompact } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const sunFloat = useSharedValue(0);
  const windSway = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    sunFloat.set(
      withRepeat(
        withSequence(
          withTiming(-3, { duration: 1600, easing: motion.easing.standard }),
          withTiming(2, { duration: 1600, easing: motion.easing.standard })
        ),
        -1,
        true
      )
    );
    windSway.set(
      withRepeat(
        withSequence(
          withTiming(3, { duration: 1400, easing: motion.easing.standard }),
          withTiming(-1, { duration: 1400, easing: motion.easing.standard })
        ),
        -1,
        true
      )
    );
  }, [motion.easing.standard, reducedMotion, sunFloat, windSway]);

  const sunStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sunFloat.value }],
  }));

  const windStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: windSway.value }],
  }));

  return (
    <View style={[isCompact ? styles.stack : styles.grid, { gap: spacing.sm }]}>
      <BaseCard
        radiusKey="md"
        elevation="sm"
        style={[styles.card, { padding: spacing.md }]}
      >
        <View style={styles.cardHeader}>
          <Animated.View style={sunStyle}>
            <CloudSun
              size={icons.sizes.md}
              color={colors.primary}
              strokeWidth={icons.strokeWidth}
            />
          </Animated.View>
          <AppText variant="metadata" color="muted" style={{ marginLeft: spacing.xs }}>
            WEATHER
          </AppText>
        </View>

        <View style={[styles.tempRow, { marginTop: spacing.xs }]}>
          <AnimatedNumber value={weather.tempC} suffix="°C" variant="h1" color="primary" />
          <AppText variant="bodySmall" color="secondary" style={{ marginLeft: spacing.xs }}>
            {weather.condition}
          </AppText>
        </View>

        <View style={[styles.metricsRow, { marginTop: spacing.sm, gap: spacing.md }]}>
          <View style={styles.metricItem}>
            <Droplets size={14} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="muted" style={{ marginLeft: 4 }}>
              {weather.humidity}
            </AppText>
          </View>
          <View style={styles.metricItem}>
            <Animated.View style={windStyle}>
              <Wind size={14} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
            </Animated.View>
            <AppText variant="caption" color="muted" style={{ marginLeft: 4 }}>
              {weather.wind}
            </AppText>
          </View>
        </View>
      </BaseCard>

      <BaseCard
        radiusKey="md"
        elevation="sm"
        muted
        style={[styles.card, { padding: spacing.md }]}
      >
        <View style={styles.cardHeader}>
          <Calendar
            size={icons.sizes.md}
            color={colors.accent}
            strokeWidth={icons.strokeWidth}
          />
          <AppText variant="metadata" color="muted" style={{ marginLeft: spacing.xs }}>
            BEST TIME
          </AppText>
        </View>

        <AppText variant="label" style={{ marginTop: spacing.xs }}>
          {bestTimeToVisit}
        </AppText>
      </BaseCard>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
  },
  stack: {
    flexDirection: 'column',
  },
  card: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tempRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
