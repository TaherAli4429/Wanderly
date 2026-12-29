import { ChevronRight, MapPin, Star } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { Destination, DestinationCategory } from '@/types';
import { formatCurrency, formatRating } from '@/utils/format';

export type LandscapeShape = 'widePostcard' | 'squareArt' | 'compactStrip';

interface LandscapeSectionRowProps {
  eyebrow: string;
  title: string;
  category: DestinationCategory;
  destinations: Destination[];
  savedIds: string[];
  horizontalPadding: number;
  shape: LandscapeShape;
  onSelectDestination: (id: string) => void;
  onToggleSave: (id: string) => void;
  onSeeAll: (category: DestinationCategory) => void;
}

function WideParallaxPostcard({
  dest,
  index,
  saved,
  scrollX,
  stepWidth,
  onPress,
  onToggleSave,
}: {
  dest: Destination;
  index: number;
  saved: boolean;
  scrollX: SharedValue<number>;
  stepWidth: number;
  onPress: () => void;
  onToggleSave: () => void;
}) {
  const { colors, icons, radius, spacing } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const imgParallax = useAnimatedStyle(() => {
    if (reducedMotion) return {};
    const center = index * stepWidth;
    const tx = interpolate(
      scrollX.value,
      [center - stepWidth, center, center + stepWidth],
      [-14, 0, 14],
      Extrapolation.CLAMP
    );
    return { transform: [{ scale: 1.1 }, { translateX: tx }] };
  });

  return (
    <BaseCard
      onPress={onPress}
      radiusKey="md"
      elevation="md"
      style={styles.wideCard}
      accessibilityLabel={`${dest.name}, ${dest.country}`}
    >
      <View style={styles.wideMedia}>
        <Animated.View style={[StyleSheet.absoluteFill, imgParallax]}>
          <AppImage
            uri={dest.imageUrl}
            blurhash={dest.blurhash}
            fallbackLabel={dest.name}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Svg
          pointerEvents="none"
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id={`wideScrim_${dest.id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.3" stopColor={colors.scrimDark} stopOpacity="0.08" />
              <Stop offset="1" stopColor={colors.scrimDark} stopOpacity="0.86" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#wideScrim_${dest.id})`} />
        </Svg>
        <View style={[styles.wideTopRow, { padding: spacing.sm }]}>
          <View
            style={[
              styles.ratingBadge,
              { backgroundColor: 'rgba(11, 27, 43, 0.65)', borderRadius: radius.full },
            ]}
          >
            <Star size={11} color={colors.star} fill={colors.star} strokeWidth={icons.strokeWidth} />
            <AppText variant="caption" color="onPhoto" style={{ marginLeft: 3 }}>
              {formatRating(dest.rating)}
            </AppText>
          </View>
          <HeartButton
            saved={saved}
            onToggle={onToggleSave}
            destinationName={dest.name}
            size="sm"
          />
        </View>
        <View style={[styles.wideBottom, { padding: spacing.sm }]}>
          <AppText variant="h3" color="onPhoto" numberOfLines={1}>
            {dest.name}
          </AppText>
          <View style={styles.rowBetween}>
            <AppText variant="caption" color="onPhotoMuted" numberOfLines={1} style={{ flex: 1 }}>
              {dest.country} • {dest.durationLabel}
            </AppText>
            <AppText variant="label" color="onPhotoAccent">
              {formatCurrency(dest.pricePerPerson)}
            </AppText>
          </View>
        </View>
      </View>
    </BaseCard>
  );
}

export function LandscapeSectionRow({
  eyebrow,
  title,
  category,
  destinations,
  savedIds,
  horizontalPadding,
  shape,
  onSelectDestination,
  onToggleSave,
  onSeeAll,
}: LandscapeSectionRowProps) {
  const { colors, icons, radius, spacing } = useAppTheme();
  const scrollX = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.set(e.contentOffset.x);
    },
  });

  if (destinations.length === 0) return null;

  const wideStep = 264 + spacing.sm;

  return (
    <View style={{ marginTop: spacing.xxl }}>
      <View style={[styles.headerRow, { paddingHorizontal: horizontalPadding, marginBottom: spacing.sm }]}>
        <View style={{ flex: 1 }}>
          <AppText variant="label" color="muted">
            {eyebrow}
          </AppText>
          <AppText variant="h2" numberOfLines={1}>
            {title}
          </AppText>
        </View>
        <Pressable
          onPress={() => onSeeAll(category)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`See all ${title}`}
          style={styles.seeAllBtn}
        >
          <AppText variant="bodySm" color="brand" weight="semibold">
            Explore
          </AppText>
          <ChevronRight size={icons.sizes.sm} color={colors.primary} strokeWidth={icons.strokeWidth} />
        </Pressable>
      </View>

      {shape === 'widePostcard' ? (
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          decelerationRate="fast"
          snapToInterval={wideStep}
          contentContainerStyle={{ paddingHorizontal: horizontalPadding, gap: spacing.sm }}
        >
          {destinations.map((dest, idx) => (
            <WideParallaxPostcard
              key={dest.id}
              dest={dest}
              index={idx}
              saved={savedIds.includes(dest.id)}
              scrollX={scrollX}
              stepWidth={wideStep}
              onPress={() => onSelectDestination(dest.id)}
              onToggleSave={() => onToggleSave(dest.id)}
            />
          ))}
        </Animated.ScrollView>
      ) : shape === 'compactStrip' ? (
        <View style={{ paddingHorizontal: horizontalPadding, gap: spacing.xs }}>
          {destinations.slice(0, 3).map((dest) => (
            <BaseCard
              key={dest.id}
              onPress={() => onSelectDestination(dest.id)}
              radiusKey="md"
              elevation="sm"
              style={{ padding: spacing.xs }}
              accessibilityLabel={`${dest.name}, ${dest.country}`}
            >
              <View style={styles.compactRow}>
                <AppImage
                  uri={dest.imageUrl}
                  blurhash={dest.blurhash}
                  fallbackLabel={dest.name}
                  style={[styles.compactThumb, { borderRadius: radius.sm }]}
                />
                <View style={{ flex: 1, marginLeft: spacing.sm }}>
                  <AppText variant="label" color="accent" numberOfLines={1}>
                    {dest.region} • {dest.durationLabel}
                  </AppText>
                  <AppText variant="h3" numberOfLines={1}>
                    {dest.name}, {dest.country}
                  </AppText>
                  <AppText variant="caption" color="secondary" numberOfLines={1}>
                    {dest.tagline}
                  </AppText>
                </View>
                <View style={styles.compactRight}>
                  <HeartButton
                    saved={savedIds.includes(dest.id)}
                    onToggle={() => onToggleSave(dest.id)}
                    destinationName={dest.name}
                    size="sm"
                    translucent={false}
                  />
                  <AppText variant="caption" color="brand" style={{ marginTop: 4 }}>
                    {formatCurrency(dest.pricePerPerson)}
                  </AppText>
                </View>
              </View>
            </BaseCard>
          ))}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: horizontalPadding, gap: spacing.sm }}
        >
          {destinations.map((dest) => (
            <BaseCard
              key={dest.id}
              onPress={() => onSelectDestination(dest.id)}
              radiusKey="md"
              elevation="sm"
              style={styles.squareCard}
              accessibilityLabel={`${dest.name}, ${dest.country}`}
            >
              <View style={styles.squareMedia}>
                <AppImage
                  uri={dest.imageUrl}
                  blurhash={dest.blurhash}
                  fallbackLabel={dest.name}
                  style={StyleSheet.absoluteFill}
                />
                <View style={[styles.squareHeart, { top: spacing.xs, right: spacing.xs }]}>
                  <HeartButton
                    saved={savedIds.includes(dest.id)}
                    onToggle={() => onToggleSave(dest.id)}
                    destinationName={dest.name}
                    size="sm"
                  />
                </View>
              </View>
              <View style={{ padding: spacing.sm }}>
                <AppText variant="h3" numberOfLines={1}>
                  {dest.name}
                </AppText>
                <View style={[styles.locationRow, { marginTop: 2 }]}>
                  <MapPin size={12} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                  <AppText variant="caption" color="secondary" numberOfLines={1} style={{ marginLeft: 4, flex: 1 }}>
                    {dest.country}
                  </AppText>
                  <AppText variant="caption" color="brand">
                    {formatCurrency(dest.pricePerPerson)}
                  </AppText>
                </View>
              </View>
            </BaseCard>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  seeAllBtn: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
  },
  wideCard: {
    width: 264,
    height: 170,
  },
  wideMedia: {
    flex: 1,
    position: 'relative',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  wideTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  wideBottom: {
    zIndex: 2,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  squareCard: {
    width: 174,
  },
  squareMedia: {
    width: '100%',
    height: 148,
    position: 'relative',
    overflow: 'hidden',
  },
  squareHeart: {
    position: 'absolute',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactThumb: {
    width: 72,
    height: 72,
  },
  compactRight: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
});
