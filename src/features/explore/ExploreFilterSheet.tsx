import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { Button } from '@/components/buttons/Button';
import { Chip } from '@/components/cards/Chip';
import { AppText } from '@/components/common/AppText';
import { BottomSheetModal } from '@/components/modals/BottomSheetModal';
import {
  PRICE_FILTERS,
  RATING_FILTERS,
  REGIONS,
  SORT_OPTIONS,
} from '@/constants/app';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { ExploreFilters, PriceRangeFilter, SortOption } from '@/types';
import { formatCurrency } from '@/utils/format';

const MIN_PRICE = 350;
const MAX_PRICE = 2500;
const PRICE_STEP = 50;

interface ExploreFilterSheetProps {
  visible: boolean;
  initialFilters: ExploreFilters;
  onClose: () => void;
  onApply: (next: Partial<ExploreFilters>) => void;
  onResetAll: () => void;
}

function snapPrice(rawRatio: number): number {
  const clamped = Math.max(0, Math.min(1, rawRatio));
  const raw = MIN_PRICE + clamped * (MAX_PRICE - MIN_PRICE);
  return Math.round(raw / PRICE_STEP) * PRICE_STEP;
}

function PriceRangeSlider({
  value,
  onChange,
}: {
  value: number;
  onChange: (nextPrice: number) => void;
}) {
  const { colors, radius, shadows, spacing, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const [trackWidth, setTrackWidth] = useState(260);
  const clampedInitialRatio = Math.max(0, Math.min(1, (value - MIN_PRICE) / (MAX_PRICE - MIN_PRICE)));
  const ratio = useSharedValue(clampedInitialRatio);
  const thumbScale = useSharedValue(1);
  const dragStartRatio = useSharedValue(clampedInitialRatio);

  const commitValue = (nextRatio: number) => {
    const snapped = snapPrice(nextRatio);
    onChange(snapped);
  };

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
  };

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      dragStartRatio.set(ratio.value);
      if (!reducedMotion) {
        thumbScale.set(withSpring(1.22, motion.spring.snappy));
      }
      runOnJS(triggerHaptic)();
    })
    .onUpdate((e) => {
      const safeWidth = Math.max(1, trackWidth);
      const nextRatio = Math.max(0, Math.min(1, dragStartRatio.value + e.translationX / safeWidth));
      ratio.set(nextRatio);
      runOnJS(commitValue)(nextRatio);
    })
    .onFinalize(() => {
      if (!reducedMotion) {
        thumbScale.set(withSpring(1, motion.spring.snappy));
      }
    });

  const tapGesture = Gesture.Tap().onEnd((e) => {
    const safeWidth = Math.max(1, trackWidth);
    const nextRatio = Math.max(0, Math.min(1, e.x / safeWidth));
    ratio.set(reducedMotion ? nextRatio : withSpring(nextRatio, motion.spring.snappy));
    runOnJS(triggerHaptic)();
    runOnJS(commitValue)(nextRatio);
  });

  const composed = Gesture.Race(panGesture, tapGesture);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(0.02, ratio.value) }],
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.max(0, ratio.value * Math.max(0, trackWidth - 26)) },
      { scale: thumbScale.value },
    ],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    const measured = e.nativeEvent.layout.width;
    if (measured > 0) setTrackWidth(measured);
  };

  return (
    <View style={{ marginTop: spacing.xs }}>
      <View style={styles.sliderHeader}>
        <AppText variant="bodySm" color="secondary">
          Maximum nightly / package limit
        </AppText>
        <View
          style={[
            styles.valuePill,
            {
              backgroundColor: value >= MAX_PRICE ? colors.surfaceMuted : colors.primarySoft,
              borderColor: value >= MAX_PRICE ? colors.border : colors.primary,
              borderRadius: radius.full,
              paddingHorizontal: spacing.sm,
              paddingVertical: 4,
            },
          ]}
        >
          <AppText variant="label" color={value >= MAX_PRICE ? 'secondary' : 'brand'}>
            {value >= MAX_PRICE
              ? `Any (${formatCurrency(MAX_PRICE)}+)`
              : `Up to ${formatCurrency(value)}`}
          </AppText>
        </View>
      </View>

      <GestureDetector gesture={composed}>
        <View style={styles.sliderHitArea} onLayout={handleLayout}>
          <View
            style={[
              styles.trackBg,
              { backgroundColor: colors.surfaceMuted, borderRadius: radius.full },
            ]}
          >
            <Animated.View
              style={[
                styles.trackFill,
                fillStyle,
                { backgroundColor: colors.primary, borderRadius: radius.full },
              ]}
            />
          </View>

          <Animated.View
            style={[
              styles.thumb,
              shadows.md,
              thumbStyle,
              {
                backgroundColor: colors.surface,
                borderColor: colors.accent,
                borderRadius: radius.full,
              },
            ]}
          >
            <View
              style={[
                styles.thumbCore,
                { backgroundColor: colors.accent, borderRadius: radius.full },
              ]}
            />
          </Animated.View>
        </View>
      </GestureDetector>

      <View style={styles.sliderScaleRow}>
        <AppText variant="caption" color="muted">
          {formatCurrency(MIN_PRICE)}
        </AppText>
        <AppText variant="caption" color="muted">
          {formatCurrency(1400)}
        </AppText>
        <AppText variant="caption" color="muted">
          {formatCurrency(MAX_PRICE)}+
        </AppText>
      </View>
    </View>
  );
}

function FilterFormContent({
  initialFilters,
  onClose,
  onApply,
  onResetAll,
}: Omit<ExploreFilterSheetProps, 'visible'>) {
  const { spacing } = useAppTheme();

  const [priceRange, setPriceRange] = useState<PriceRangeFilter>(initialFilters.priceRange);
  const [sliderMaxPrice, setSliderMaxPrice] = useState<number>(initialFilters.maxPrice ?? MAX_PRICE);
  const [minRating, setMinRating] = useState<number>(initialFilters.minRating);
  const [region, setRegion] = useState<string>(initialFilters.region);
  const [sortBy, setSortBy] = useState<SortOption>(initialFilters.sortBy);

  return (
    <BottomSheetModal
      visible
      onClose={onClose}
      title="Refine Destinations"
      subtitle="Drag the price cap slider or choose rating, region, and sort order."
      footer={
        <View style={[styles.footerRow, { gap: spacing.sm }]}>
          <View style={styles.flex}>
            <Button
              label="Reset"
              variant="outline"
              onPress={() => {
                onResetAll();
                onClose();
              }}
            />
          </View>
          <View style={styles.flex}>
            <Button
              label="Apply Filters"
              variant="primary"
              onPress={() => {
                onApply({
                  priceRange,
                  maxPrice: sliderMaxPrice >= MAX_PRICE ? null : sliderMaxPrice,
                  minRating,
                  region,
                  sortBy,
                });
                onClose();
              }}
            />
          </View>
        </View>
      }
    >
      {/* Interactive Animated Price Slider */}
      <AppText variant="label" color="primary">
        Budget Cap Slider
      </AppText>
      <PriceRangeSlider
        key={String(initialFilters.maxPrice ?? MAX_PRICE)}
        value={sliderMaxPrice}
        onChange={(next) => {
          setSliderMaxPrice(next);
          if (priceRange !== 'all') setPriceRange('all');
        }}
      />

      {/* Quick Budget Presets */}
      <AppText variant="label" color="primary" style={{ marginTop: spacing.lg }}>
        Quick Budget Tiers
      </AppText>
      <View style={[styles.wrapRow, { marginTop: spacing.xs, gap: spacing.xs }]}>
        {PRICE_FILTERS.map((opt) => (
          <Chip
            key={opt.id}
            label={opt.label}
            selected={priceRange === opt.id && (opt.id !== 'all' || sliderMaxPrice >= MAX_PRICE)}
            onPress={() => {
              setPriceRange(opt.id);
              if (opt.id !== 'all') {
                setSliderMaxPrice(MAX_PRICE);
              }
            }}
          />
        ))}
      </View>

      {/* Rating */}
      <AppText variant="label" color="primary" style={{ marginTop: spacing.lg }}>
        Minimum traveler rating
      </AppText>
      <View style={[styles.wrapRow, { marginTop: spacing.xs, gap: spacing.xs }]}>
        {RATING_FILTERS.map((opt) => (
          <Chip
            key={String(opt.value)}
            label={opt.label}
            selected={minRating === opt.value}
            onPress={() => setMinRating(opt.value)}
          />
        ))}
      </View>

      {/* Region / Location */}
      <AppText variant="label" color="primary" style={{ marginTop: spacing.lg }}>
        Region
      </AppText>
      <View style={[styles.wrapRow, { marginTop: spacing.xs, gap: spacing.xs }]}>
        {REGIONS.map((loc) => (
          <Chip
            key={loc}
            label={loc}
            selected={region === loc}
            onPress={() => setRegion(loc)}
          />
        ))}
      </View>

      {/* Sort */}
      <AppText variant="label" color="primary" style={{ marginTop: spacing.lg }}>
        Sort results
      </AppText>
      <View style={[styles.wrapRow, { marginTop: spacing.xs, gap: spacing.xs }]}>
        {SORT_OPTIONS.map((opt) => (
          <Chip
            key={opt.id}
            label={opt.label}
            selected={sortBy === opt.id}
            onPress={() => setSortBy(opt.id)}
          />
        ))}
      </View>
    </BottomSheetModal>
  );
}

export function ExploreFilterSheet({
  visible,
  initialFilters,
  onClose,
  onApply,
  onResetAll,
}: ExploreFilterSheetProps) {
  if (!visible) return null;
  return (
    <FilterFormContent
      initialFilters={initialFilters}
      onClose={onClose}
      onApply={onApply}
      onResetAll={onResetAll}
    />
  );
}

const styles = StyleSheet.create({
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valuePill: {
    borderWidth: 1,
  },
  sliderHitArea: {
    height: 44,
    justifyContent: 'center',
    position: 'relative',
    marginTop: 6,
  },
  trackBg: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  trackFill: {
    width: '100%',
    height: '100%',
    transformOrigin: 'left center',
  },
  thumb: {
    position: 'absolute',
    left: 0,
    width: 26,
    height: 26,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbCore: {
    width: 8,
    height: 8,
  },
  sliderScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  footerRow: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
});
