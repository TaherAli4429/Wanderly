import { BlurView } from 'expo-blur';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  MessageSquarePlus,
  Share2,
  Star,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StaggerView } from '@/components/animations/StaggerView';
import { EmptyState } from '@/components/brand/EmptyState';
import { Button } from '@/components/buttons/Button';
import { BaseCard } from '@/components/cards/BaseCard';
import { HeartButton } from '@/components/cards/HeartButton';
import { AppText } from '@/components/common/AppText';
import { Avatar } from '@/components/common/Avatar';
import { IconButton } from '@/components/common/IconButton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { BudgetBreakdownCard } from '@/features/destinations/BudgetBreakdownCard';
import { GalleryHero } from '@/features/destinations/GalleryHero';
import { HighlightsAndTipsSection } from '@/features/destinations/HighlightsAndTipsSection';
import { WeatherSeasonGrid } from '@/features/destinations/WeatherSeasonGrid';
import { CreateTripSheet } from '@/features/trips/CreateTripSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useDestinationStore } from '@/store/useDestinationStore';
import { useReviewStore } from '@/store/useReviewStore';
import { useWishlistStore } from '@/store/useWishlistStore';
import { formatDisplayDate, formatPricePerPerson, formatRating } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

export default function DestinationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, shadows, spacing, icons, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, height } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const destinations = useDestinationStore((s) => s.destinations);
  const markRecentlyViewed = useDestinationStore((s) => s.markRecentlyViewed);
  const savedIds = useWishlistStore((s) => s.savedIds);
  const toggleFavorite = useWishlistStore((s) => s.toggleFavorite);
  const allReviews = useReviewStore((s) => s.reviews);

  const destination = destinations.find((d) => d.id === id);
  const destinationReviews = allReviews
    .filter((r) => r.destinationId === id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const [planSheetVisible, setPlanSheetVisible] = useState(false);
  const [shareBanner, setShareBanner] = useState<string | null>(null);

  const scrollY = useSharedValue(0);
  const heroHeight = Math.min(Math.max(Math.round(height * 0.44), 300), 420);

  useEffect(() => {
    if (destination) {
      markRecentlyViewed(destination.id);
    }
  }, [destination, markRecentlyViewed]);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
    },
  });

  const stickyHeaderBgStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [heroHeight - 120, heroHeight - 50],
      [0, 1],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const scrollProgressStyle = useAnimatedStyle(() => {
    const ratio = interpolate(
      scrollY.value,
      [0, heroHeight * 2.2],
      [0.05, 1],
      Extrapolation.CLAMP
    );
    return { transform: [{ scaleX: ratio }] };
  });

  const stickyCtaStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      scrollY.value,
      [heroHeight * 0.35, heroHeight * 0.72],
      [0, 1],
      Extrapolation.CLAMP
    );
    return {
      opacity: progress,
      transform: [{ translateY: reducedMotion ? 0 : interpolate(progress, [0, 1], [140, 0]) }],
    };
  });

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  if (!destination) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={{ padding: horizontalPadding }}>
          <IconButton onPress={handleBack} accessibilityLabel="Go back">
            <ArrowLeft size={icons.sizes.md} color={colors.textPrimary} strokeWidth={icons.strokeWidth} />
          </IconButton>
        </View>
        <EmptyState
          variant="error"
          title="Destination not found"
          description="This editorial dispatch could not be located."
          actionLabel="Return Home"
          onAction={() => router.replace('/(tabs)')}
        />
      </View>
    );
  }

  const isSaved = savedIds.includes(destination.id);

  const handleShare = async () => {
    try {
      await Share.share({
        title: `${destination.name}, ${destination.country}`,
        message: `Discover ${destination.name}, ${destination.country} on Wanderly — ${destination.tagline} (${formatPricePerPerson(destination.pricePerPerson)}).`,
      });
    } catch {
      setShareBanner(`Share link ready for ${destination.name}, ${destination.country}.`);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      {/* Collapsing BlurView Floating Header + Scroll Progress */}
      <View
        style={[
          styles.floatingHeader,
          {
            paddingTop: insets.top + spacing.xs,
            paddingHorizontal: horizontalPadding,
            paddingBottom: spacing.xs,
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, stickyHeaderBgStyle]}
        >
          <BlurView
            intensity={64}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: isDark
                  ? 'rgba(17, 36, 55, 0.78)'
                  : 'rgba(255, 255, 255, 0.88)',
                borderBottomColor: colors.border,
                borderBottomWidth: StyleSheet.hairlineWidth,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.headerProgress,
              scrollProgressStyle,
              { backgroundColor: colors.accent },
            ]}
          />
        </Animated.View>

        <IconButton
          variant="translucent"
          onPress={handleBack}
          accessibilityLabel="Back to previous screen"
        >
          <ArrowLeft size={icons.sizes.md} color={colors.onPhoto} strokeWidth={icons.strokeWidth} />
        </IconButton>

        <Animated.View style={[styles.stickyTitleWrap, stickyHeaderBgStyle]}>
          <AppText variant="h3" numberOfLines={1}>
            {destination.name}
          </AppText>
        </Animated.View>

        <View style={[styles.headerActions, { gap: spacing.xs }]}>
          <IconButton
            variant="translucent"
            onPress={() => {
              void handleShare();
            }}
            accessibilityLabel={`Share ${destination.name}`}
          >
            <Share2 size={icons.sizes.md} color={colors.onPhoto} strokeWidth={icons.strokeWidth} />
          </IconButton>

          <HeartButton
            saved={isSaved}
            onToggle={() => toggleFavorite(destination.id)}
            destinationName={destination.name}
          />
        </View>
      </View>

      {/* Main Scroll */}
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingBottom: 118 + insets.bottom,
        }}
      >
        <GalleryHero
          galleryUrls={destination.galleryUrls}
          blurhash={destination.blurhash}
          destinationName={destination.name}
          heroHeight={heroHeight}
          scrollY={scrollY}
        />

        <View
          style={[
            styles.contentSheet,
            {
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.md,
              borderTopRightRadius: radius.md,
              paddingHorizontal: horizontalPadding,
              paddingTop: spacing.xl,
              gap: spacing.xl,
            },
          ]}
        >
          {shareBanner ? (
            <ToastBanner
              visible
              type="info"
              message={shareBanner}
              onDismiss={() => setShareBanner(null)}
            />
          ) : null}

          {/* Title & Rating Header */}
          <StaggerView index={0}>
            <View style={styles.categoryLine}>
              <AppText variant="label" color="accent">
                {destination.region} • {destination.category}
              </AppText>
              <AppText variant="caption" color="muted">
                {destination.durationLabel}
              </AppText>
            </View>

            <AppText variant="display" style={{ marginTop: 4 }}>
              {destination.name}
            </AppText>

            <View style={[styles.locationAndRating, { marginTop: spacing.xs }]}>
              <View style={styles.locationInline}>
                <MapPin size={16} color={colors.primary} strokeWidth={icons.strokeWidth} />
                <AppText variant="bodySm" color="secondary" style={{ marginLeft: 5 }}>
                  {destination.country}
                </AppText>
              </View>

              <Pressable
                onPress={() => setPlanSheetVisible(true)}
                accessibilityRole="button"
                accessibilityLabel={`Plan trip to ${destination.name}`}
                style={[
                  styles.ratingPill,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primary,
                    borderRadius: radius.full,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                  },
                ]}
              >
                <AppText variant="caption" color="brand" weight="semibold">
                  Plan Trip
                </AppText>
              </Pressable>

              <Pressable
                onPress={() =>
                  router.push({ pathname: '/reviews/[id]', params: { id: destination.id } })
                }
                accessibilityRole="button"
                accessibilityLabel={`Rated ${formatRating(destination.rating)} from ${destination.reviewsCount} reviews`}
                style={[
                  styles.ratingPill,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                  },
                ]}
              >
                <Star
                  size={14}
                  color={colors.star}
                  fill={colors.star}
                  strokeWidth={icons.strokeWidth}
                />
                <AppText variant="bodySm" weight="semibold" style={{ marginLeft: 5 }}>
                  {formatRating(destination.rating)}
                </AppText>
                <AppText variant="caption" color="secondary" style={{ marginLeft: 4 }}>
                  ({destination.reviewsCount} reviews)
                </AppText>
              </Pressable>
            </View>

            <AppText variant="bodyLg" color="secondary" style={{ marginTop: spacing.md }}>
              {destination.description}
            </AppText>
          </StaggerView>

          {/* Weather & Best Time */}
          <StaggerView index={1}>
            <WeatherSeasonGrid
              weather={destination.weather}
              bestTimeToVisit={destination.bestTimeToVisit}
            />
          </StaggerView>

          {/* Highlights, Attractions, Things To Do, Tips */}
          <StaggerView index={2}>
            <HighlightsAndTipsSection
              highlights={destination.highlights}
              attractions={destination.attractions}
              thingsToDo={destination.thingsToDo}
              travelTips={destination.travelTips}
            />
          </StaggerView>

          {/* Budget Breakdown */}
          <StaggerView index={3}>
            <BudgetBreakdownCard budget={destination.budget} />
          </StaggerView>

          {/* Traveler Reviews Preview */}
          <StaggerView index={4}>
            <View style={styles.reviewsHeader}>
              <AppText variant="h3">Reviews</AppText>

              <Pressable
                onPress={() =>
                  router.push({ pathname: '/reviews/[id]', params: { id: destination.id } })
                }
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Open all reviews and write a review"
                style={styles.allReviewsLink}
              >
                <MessageSquarePlus
                  size={16}
                  color={colors.primary}
                  strokeWidth={icons.strokeWidth}
                />
                <AppText variant="bodySm" color="brand" weight="semibold" style={{ marginLeft: 6 }}>
                  {destinationReviews.length > 0 ? `All (${destinationReviews.length})` : 'Write Review'}
                </AppText>
                <ChevronRight size={16} color={colors.primary} strokeWidth={icons.strokeWidth} />
              </Pressable>
            </View>

            <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
              {destinationReviews.slice(0, 2).map((review) => (
                <BaseCard
                  key={review.id}
                  radiusKey="sm"
                  elevation="sm"
                  style={{ padding: spacing.md }}
                >
                  <View style={styles.reviewAuthorRow}>
                    <Avatar uri={review.userAvatar} name={review.userName} size={36} />
                    <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                      <AppText variant="bodySm" weight="semibold" numberOfLines={1}>
                        {review.userName}
                      </AppText>
                      <AppText variant="caption" color="muted">
                        {formatDisplayDate(review.createdAt)} • {review.travelSeason}
                      </AppText>
                    </View>
                    <View style={styles.reviewStarBox}>
                      <Star
                        size={13}
                        color={colors.star}
                        fill={colors.star}
                        strokeWidth={icons.strokeWidth}
                      />
                      <AppText variant="caption" style={{ marginLeft: 3 }}>
                        {review.rating.toFixed(1)}
                      </AppText>
                    </View>
                  </View>

                  <AppText variant="bodySm" weight="semibold" style={{ marginTop: spacing.xs }}>
                    {review.title}
                  </AppText>
                  <AppText variant="bodySm" color="secondary" style={{ marginTop: 4 }}>
                    {review.comment}
                  </AppText>
                </BaseCard>
              ))}
            </View>
          </StaggerView>
        </View>
      </Animated.ScrollView>

      {/* Sticky Bottom CTA Revealed on Scroll */}
      <Animated.View
        style={[
          styles.stickyFooter,
          shadows.lg,
          stickyCtaStyle,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <View style={{ flex: 1, paddingRight: spacing.md }}>
          <AppText variant="label" color="muted">
            FROM
          </AppText>
          <AppText variant="price" color="brand" numberOfLines={1}>
            {formatPricePerPerson(destination.pricePerPerson)}
          </AppText>
        </View>

        <View style={{ minWidth: 164 }}>
          <Button
            label="Plan Trip"
            size="lg"
            shimmer
            variant="primary"
            onPress={() => setPlanSheetVisible(true)}
          />
        </View>
      </Animated.View>

      <CreateTripSheet
        visible={planSheetVisible}
        preselectedDestination={destination}
        onClose={() => setPlanSheetVisible(false)}
        onCreated={(trip) => {
          router.push({ pathname: '/trips/[id]', params: { id: trip.id } });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerProgress: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    transformOrigin: 'left center',
  },
  stickyTitleWrap: {
    flex: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contentSheet: {
    marginTop: -24,
  },
  categoryLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  locationAndRating: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  locationInline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingPill: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  allReviewsLink: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewStarBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
