import { Wallet } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedNumber } from '@/components/animations/AnimatedNumber';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { BudgetBreakdown } from '@/types';
import { formatCurrency } from '@/utils/format';

interface BudgetBreakdownCardProps {
  budget: BudgetBreakdown;
}

function AnimatedBudgetBar({
  ratio,
  color,
  delayMs,
}: {
  ratio: number;
  color: string;
  delayMs: number;
}) {
  const { colors, radius, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const fill = useSharedValue(reducedMotion ? ratio : 0);

  useEffect(() => {
    if (reducedMotion) {
      fill.set(ratio);
      return;
    }
    fill.set(
      withDelay(
        delayMs,
        withTiming(ratio, {
          duration: motion.duration.cinematic,
          easing: motion.easing.standard,
        })
      )
    );
  }, [delayMs, fill, motion.duration.cinematic, motion.easing.standard, ratio, reducedMotion]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(0.04, fill.value) }],
  }));

  return (
    <View
      style={[
        styles.barTrack,
        { backgroundColor: colors.surfaceMuted, borderRadius: radius.full },
      ]}
    >
      <Animated.View
        style={[
          styles.barFill,
          barStyle,
          { backgroundColor: color, borderRadius: radius.full },
        ]}
      />
    </View>
  );
}

export function BudgetBreakdownCard({ budget }: BudgetBreakdownCardProps) {
  const { colors, spacing, icons } = useAppTheme();

  const stayTotal = budget.stayPerNight * Math.max(1, budget.recommendedDays - 1);
  const diningTotal = budget.diningDaily * budget.recommendedDays;
  const activitiesTotal = budget.activitiesDaily * budget.recommendedDays;
  const estimatedTotal = Math.max(1, budget.flights + stayTotal + diningTotal + activitiesTotal);

  const lines = [
    {
      label: 'Round-trip airfare estimate',
      amount: budget.flights,
      color: colors.navyAnchor,
    },
    {
      label: `Boutique stay (${budget.recommendedDays - 1} nights × ${formatCurrency(budget.stayPerNight)})`,
      amount: stayTotal,
      color: colors.primary,
    },
    {
      label: `Dining & cafes (${budget.recommendedDays} days)`,
      amount: diningTotal,
      color: colors.accent,
    },
    {
      label: `Guides & experiences (${budget.recommendedDays} days)`,
      amount: activitiesTotal,
      color: colors.star,
    },
  ];

  return (
    <BaseCard radiusKey="md" elevation="sm" style={{ padding: spacing.md }}>
      <View style={styles.header}>
        <View style={styles.titleLeft}>
          <Wallet size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
          <AppText variant="h3" style={{ marginLeft: spacing.xs }}>
            Estimated Budget
          </AppText>
        </View>
        <AppText variant="caption" color="muted">
          {budget.recommendedDays}-day guide
        </AppText>
      </View>

      <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
        {lines.map((line, index) => (
          <View key={line.label}>
            <View style={styles.lineRow}>
              <AppText variant="bodySm" color="secondary" style={{ flex: 1, paddingRight: spacing.sm }}>
                {line.label}
              </AppText>
              <AppText variant="bodySm" weight="semibold">
                {formatCurrency(line.amount)}
              </AppText>
            </View>
            <AnimatedBudgetBar
              ratio={line.amount / estimatedTotal}
              color={line.color}
              delayMs={index * 70}
            />
          </View>
        ))}
      </View>

      <View
        style={[
          styles.totalRow,
          {
            marginTop: spacing.md,
            paddingTop: spacing.sm,
            borderTopColor: colors.border,
          },
        ]}
      >
        <AppText variant="label" color="muted">
          TOTAL PER PERSON
        </AppText>
        <AnimatedNumber
          value={estimatedTotal}
          formatAsCurrency
          variant="price"
          color="brand"
        />
      </View>
    </BaseCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barTrack: {
    height: 5,
    width: '100%',
    marginTop: 5,
    overflow: 'hidden',
  },
  barFill: {
    height: 5,
    width: '100%',
    transformOrigin: 'left center',
  },
  totalRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
