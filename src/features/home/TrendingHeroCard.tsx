import { LinearGradient } from 'expo-linear-gradient';
import { Star } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { Destination } from '@/types';
import { formatCurrency, formatPricePerPerson, formatRating } from '@/utils/format';

interface TrendingHeroCardProps {
  destination: Destination;
  saved: boolean;
  index: number;
  width: number;
  stepWidth: number;
  scrollX?: SharedValue<number>;
  onPress: (id: string) => void;
  onToggleSave: (id: string) => void;
}

function TrendingHeroCardComponent({
  destination,
  saved,
  index,
  width,
  stepWidth,
  scrollX,
  onPress,
  onToggleSave,
}: TrendingHeroCardProps) {
  const { colors, radius, spacing, icons } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const cardHeight = Math.round(width * 1.18);

  const carouselScaleStyle = useAnimatedStyle(() => {
    if (!scrollX || reducedMotion) return {};
    const center = index * stepWidth;
    const inputRange = [center - stepWidth, center, center + stepWidth];
    const scale = interpolate(scrollX.value, inputRange, [0.95, 1, 0.95], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, inputRange, [0.88, 1, 0.88], Extrapolation.CLAMP);
    return {
      transform: [{ scale }],
      opacity,
    };
  });

  const innerParallaxStyle = useAnimatedStyle(() => {
    if (!scrollX || reducedMotion) return {};
    const center = index * stepWidth;
    const inputRange = [center - stepWidth, center, center + stepWidth];
    const translateX = interpolate(scrollX.value, inputRange, [-14, 0, 14], Extrapolation.CLAMP);
    return {
      transform: [{ scale: 1.08 }, { translateX }],
    };
  });

  return (
    <Animated.View style={carouselScaleStyle}>
      <BaseCard
        onPress={() => onPress(destination.id)}
        radiusKey="md"
        elevation="md"
        style={{ width, height: cardHeight }}
        accessibilityLabel={`${destination.name}, ${destination.country}, ${formatPricePerPerson(destination.pricePerPerson)}`}
      >
        <View style={styles.mediaWrap}>
          <Animated.View style={[StyleSheet.absoluteFill, innerParallaxStyle]}>
            <AppImage
              uri={destination.imageUrl}
              blurhash={destination.blurhash}
              fallbackLabel={destination.name}
              sizePreset="hero"
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          <LinearGradient
            pointerEvents="none"
            colors={['transparent', 'rgba(11, 27, 43, 0.42)', 'rgba(11, 27, 43, 0.88)']}
            locations={[0.35, 0.68, 1]}
            style={StyleSheet.absoluteFill}
          />

          <View style={[styles.topRow, { padding: spacing.md }]}>
            <View
              style={[
                styles.ratingBadge,
                {
                  backgroundColor: 'rgba(11, 27, 43, 0.64)',
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 5,
                },
              ]}
            >
              <Star
                size={13}
                color={colors.star}
                fill={colors.star}
                strokeWidth={icons.strokeWidth}
              />
              <AppText variant="caption" color="onPhoto" style={{ marginLeft: 4 }}>
                {formatRating(destination.rating)}
              </AppText>
            </View>

            <HeartButton
              saved={saved}
              onToggle={() => onToggleSave(destination.id)}
              destinationName={destination.name}
              size="sm"
            />
          </View>

          <View style={[styles.bottomCopy, { padding: spacing.md }]}>
            <AppText variant="label" color="onPhotoAccent">
              {destination.category}
            </AppText>
            <AppText variant="h1" color="onPhoto" numberOfLines={1} style={{ marginTop: 2 }}>
              {destination.name}
            </AppText>
            <View style={[styles.footerMeta, { marginTop: spacing.xxs }]}>
              <AppText
                variant="bodySm"
                color="onPhotoMuted"
                numberOfLines={1}
                style={{ flex: 1 }}
              >
                {destination.country} • {destination.durationLabel}
              </AppText>
              <AppText variant="price" color="onPhoto">
                {formatCurrency(destination.pricePerPerson)}
              </AppText>
            </View>
          </View>
        </View>
      </BaseCard>
    </Animated.View>
  );
}

export const TrendingHeroCard = React.memo(TrendingHeroCardComponent);

const styles = StyleSheet.create({
  mediaWrap: {
    flex: 1,
    justifyContent: 'space-between',
    position: 'relative',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bottomCopy: {
    zIndex: 2,
  },
  footerMeta: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
});
