import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, MessageSquarePlus, Star, Trash2 } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedNumber } from '@/components/animations/AnimatedNumber';
import { CelebrationOverlay } from '@/components/animations/CelebrationOverlay';
import { EmptyState } from '@/components/brand/EmptyState';
import { Button } from '@/components/buttons/Button';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { Avatar } from '@/components/common/Avatar';
import { IconButton } from '@/components/common/IconButton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { WriteReviewSheet } from '@/features/reviews/WriteReviewSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useAuthStore } from '@/store/useAuthStore';
import { useDestinationStore } from '@/store/useDestinationStore';
import { useReviewStore } from '@/store/useReviewStore';
import { computeRatingDistribution, formatDisplayDate } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

function AnimatedDistributionBar({
  percentage,
  delayMs,
}: {
  percentage: number;
  delayMs: number;
}) {
  const { colors, radius, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const fill = useSharedValue(reducedMotion ? percentage / 100 : 0);

  useEffect(() => {
    const target = percentage / 100;
    if (reducedMotion) {
      fill.set(target);
      return;
    }
    fill.set(
      withDelay(
        delayMs,
        withTiming(target, {
          duration: motion.duration.cinematic,
          easing: motion.easing.standard,
        })
      )
    );
  }, [delayMs, fill, motion.duration.cinematic, motion.easing.standard, percentage, reducedMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(0.02, fill.value) }],
    opacity: percentage === 0 ? 0.15 : 1,
  }));

  return (
    <View
      style={[
        styles.barTrack,
        { backgroundColor: colors.surface, borderRadius: radius.full },
      ]}
    >
      <Animated.View
        style={[
          styles.barFill,
          fillStyle,
          { backgroundColor: colors.primary, borderRadius: radius.full },
        ]}
      />
    </View>
  );
}

export default function DestinationReviewsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, spacing, icons } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const destinations = useDestinationStore((s) => s.destinations);
  const currentUserId = useAuthStore((s) => s.user?.id ?? null);
  const allReviews = useReviewStore((s) => s.reviews);
  const reviewError = useReviewStore((s) => s.errorMessage);
  const loadReviewsForDestination = useReviewStore((s) => s.loadReviewsForDestination);
  const deleteReview = useReviewStore((s) => s.deleteReview);

  useEffect(() => {
    if (id) {
      void loadReviewsForDestination(id);
    }
  }, [id, loadReviewsForDestination]);

  const destination = destinations.find((d) => d.id === id);

  const reviews = useMemo(
    () =>
      allReviews
        .filter((r) => r.destinationId === id)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [allReviews, id]
  );

  const distribution = useMemo(
    () => computeRatingDistribution(reviews),
    [reviews]
  );

  const [writeVisible, setWriteVisible] = useState(false);
  const [submittedToast, setSubmittedToast] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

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
          <IconButton onPress={handleBack} accessibilityLabel="Back">
            <ArrowLeft size={icons.sizes.md} color={colors.textPrimary} strokeWidth={icons.strokeWidth} />
          </IconButton>
        </View>
        <EmptyState
          variant="reviews"
          title="Destination not found"
          description="Unable to load traveler reviews."
          actionLabel="Return Home"
          onAction={() => router.replace('/(tabs)')}
        />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + spacing.xs,
            paddingHorizontal: horizontalPadding,
            paddingBottom: spacing.sm,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.topRow}>
          <IconButton onPress={handleBack} accessibilityLabel="Back to destination details">
            <ArrowLeft size={icons.sizes.md} color={colors.textPrimary} strokeWidth={icons.strokeWidth} />
          </IconButton>
          <View style={styles.titleCenter}>
            <AppText variant="label" color="muted">
              TRAVELER REVIEWS
            </AppText>
            <AppText variant="h3" numberOfLines={1}>
              {destination.name}, {destination.country}
            </AppText>
          </View>
          <View style={{ width: 44 }} />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.md,
          paddingBottom: Math.max(insets.bottom, spacing.xxl),
          gap: spacing.lg,
        }}
      >
        {actionError || reviewError ? (
          <ToastBanner
            visible
            type="error"
            durationMs={4500}
            message={actionError ?? reviewError ?? ''}
            onDismiss={() => setActionError(null)}
          />
        ) : null}

        {submittedToast ? (
          <ToastBanner
            visible
            type="success"
            message="Your review has been published locally."
            onDismiss={() => setSubmittedToast(false)}
          />
        ) : null}

        {/* Rating Summary & Animated Distribution Bars */}
        <BaseCard radiusKey="md" elevation="md" muted style={{ padding: spacing.lg }}>
          <View style={[styles.summaryRow, { gap: spacing.lg }]}>
            <View style={styles.scoreBlock}>
              <AnimatedNumber
                value={destination.rating}
                decimals={2}
                variant="display"
                color="brand"
              />
              <View style={[styles.starsInline, { marginTop: 4 }]}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={14}
                    color={colors.star}
                    fill={s <= Math.round(destination.rating) ? colors.star : 'transparent'}
                    strokeWidth={icons.strokeWidth}
                  />
                ))}
              </View>
              <AppText variant="caption" color="secondary" style={{ marginTop: 4 }}>
                {destination.reviewsCount} total ratings
              </AppText>
            </View>

            <View style={{ flex: 1, gap: 6 }}>
              {distribution.map((bucket, idx) => (
                <View key={bucket.stars} style={styles.barRow}>
                  <AppText variant="caption" style={{ width: 14 }}>
                    {bucket.stars}
                  </AppText>
                  <Star
                    size={11}
                    color={colors.star}
                    fill={colors.star}
                    strokeWidth={icons.strokeWidth}
                  />
                  <AnimatedDistributionBar
                    percentage={bucket.percentage}
                    delayMs={idx * 65}
                  />
                  <AppText variant="caption" color="muted" style={{ width: 28, textAlign: 'right' }}>
                    {bucket.count}
                  </AppText>
                </View>
              ))}
            </View>
          </View>

          <View style={{ marginTop: spacing.lg }}>
            <Button
              label="Write a Review"
              variant="primary"
              size="lg"
              shimmer
              onPress={() => setWriteVisible(true)}
              leftIcon={
                <MessageSquarePlus
                  size={icons.sizes.sm}
                  color={colors.onPrimary}
                  strokeWidth={icons.strokeWidth}
                />
              }
            />
          </View>
        </BaseCard>

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <EmptyState
            variant="reviews"
            title="No written stories yet"
            description={`Share the first firsthand review for ${destination.name}.`}
            actionLabel="Write First Review"
            onAction={() => setWriteVisible(true)}
          />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {reviews.map((review, index) => (
              <Animated.View
                key={review.id}
                entering={
                  reducedMotion
                    ? undefined
                    : FadeInDown.delay(Math.min(index, 5) * 55).duration(240)
                }
              >
                <BaseCard radiusKey="sm" elevation="sm" style={{ padding: spacing.md }}>
                  <View style={styles.authorRow}>
                    <Avatar uri={review.userAvatar} name={review.userName} size={40} />
                    <View style={{ flex: 1, marginLeft: spacing.sm }}>
                      <AppText variant="bodySm" weight="semibold">
                        {review.userName}
                      </AppText>
                      <AppText variant="caption" color="muted">
                        {formatDisplayDate(review.createdAt)} • {review.travelSeason}
                      </AppText>
                    </View>
                    <View
                      style={[
                        styles.ratingBadge,
                        {
                          backgroundColor: colors.surfaceMuted,
                          borderRadius: radius.full,
                          paddingHorizontal: spacing.xs,
                          paddingVertical: 4,
                        },
                      ]}
                    >
                      <Star
                        size={13}
                        color={colors.star}
                        fill={colors.star}
                        strokeWidth={icons.strokeWidth}
                      />
                      <AppText variant="caption" style={{ marginLeft: 4 }}>
                        {review.rating.toFixed(1)}
                      </AppText>
                    </View>
                    {currentUserId && review.userId === currentUserId ? (
                      <Pressable
                        onPress={() => {
                          setActionError(null);
                          void deleteReview(review.id, destination.id).catch((err) => {
                            setActionError(
                              err instanceof Error
                                ? err.message
                                : 'Unable to delete review.'
                            );
                          });
                        }}
                        hitSlop={6}
                        accessibilityRole="button"
                        accessibilityLabel="Delete your review"
                        style={{ marginLeft: spacing.xs, padding: 6 }}
                      >
                        <Trash2
                          size={16}
                          color={colors.error}
                          strokeWidth={icons.strokeWidth}
                        />
                      </Pressable>
                    ) : null}
                  </View>

                  <AppText variant="body" weight="semibold" style={{ marginTop: spacing.sm }}>
                    {review.title}
                  </AppText>
                  <AppText variant="bodySm" color="secondary" style={{ marginTop: 4 }}>
                    {review.comment}
                  </AppText>
                </BaseCard>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      <WriteReviewSheet
        visible={writeVisible}
        destinationId={destination.id}
        destinationName={destination.name}
        onClose={() => setWriteVisible(false)}
        onSubmitted={() => {
          setSubmittedToast(true);
          setShowConfetti(true);
        }}
      />

      <CelebrationOverlay
        visible={showConfetti}
        onFinish={() => setShowConfetti(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreBlock: {
    alignItems: 'center',
    minWidth: 96,
  },
  starsInline: {
    flexDirection: 'row',
    gap: 2,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barTrack: {
    flex: 1,
    height: 7,
    marginLeft: 8,
    overflow: 'hidden',
  },
  barFill: {
    height: 7,
    width: '100%',
    transformOrigin: 'left center',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
