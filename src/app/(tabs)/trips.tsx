import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Calendar, ChevronRight, Plus, Trash2, Users } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CelebrationOverlay } from '@/components/animations/CelebrationOverlay';
import { BrandLoader } from '@/components/brand/BrandLoader';
import { EmptyState } from '@/components/brand/EmptyState';
import { Button } from '@/components/buttons/Button';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { ListRowSkeleton } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { ConfirmSheet } from '@/components/modals/ConfirmSheet';
import { CreateTripSheet } from '@/features/trips/CreateTripSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useBookingStore } from '@/store/useBookingStore';
import { useTripStore } from '@/store/useTripStore';
import { Trip } from '@/types';
import { formatCurrency, formatDateRange } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

export default function TripsScreen() {
  const { colors, radius, shadows, spacing, icons, motion } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const trips = useTripStore((s) => s.trips);
  const bookings = useBookingStore((s) => s.bookings);
  const isLoading = useTripStore((s) => s.isLoading);
  const tripError = useTripStore((s) => s.errorMessage);
  const refresh = useTripStore((s) => s.refresh);
  const loadBookings = useBookingStore((s) => s.loadBookings);
  const deleteTrip = useTripStore((s) => s.deleteTrip);

  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [segmentWidth, setSegmentWidth] = useState(320);
  const [createVisible, setCreateVisible] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [tripToDelete, setTripToDelete] = useState<Trip | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const pillWidth = Math.max(80, (segmentWidth - 8) / 2);
  const pillX = useSharedValue(tab === 'upcoming' ? 0 : pillWidth);

  useEffect(() => {
    const target = tab === 'upcoming' ? 0 : pillWidth;
    pillX.set(reducedMotion ? target : withSpring(target, motion.spring.snappy));
  }, [motion.spring.snappy, pillWidth, pillX, reducedMotion, tab]);

  const slidingPillStyle = useAnimatedStyle(() => ({
    width: pillWidth,
    transform: [{ translateX: pillX.value }],
  }));

  const handleSegmentLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setSegmentWidth(w);
  };

  const filteredTrips = useMemo(
    () => trips.filter((t) => t.status === tab),
    [tab, trips]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refresh(), loadBookings()]);
    setRefreshing(false);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + spacing.sm,
            paddingHorizontal: horizontalPadding,
            paddingBottom: spacing.sm,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.titleRow}>
          <View>
            <AppText variant="h1">My Trips</AppText>
          </View>

          <Button
            label="New Trip"
            fullWidth={false}
            variant="primary"
            onPress={() => setCreateVisible(true)}
            leftIcon={
              <Plus
                size={icons.sizes.sm}
                color={colors.onPrimary}
                strokeWidth={icons.strokeWidth}
              />
            }
          />
        </View>

        {/* Animated Sliding Segmented Tab Switch */}
        <View
          onLayout={handleSegmentLayout}
          style={[
            styles.segmentWrap,
            {
              backgroundColor: colors.surfaceMuted,
              borderColor: colors.border,
              borderRadius: radius.full,
              marginTop: spacing.md,
              padding: 4,
            },
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.segmentPill,
              shadows.sm,
              slidingPillStyle,
              {
                backgroundColor: colors.surface,
                borderRadius: radius.full,
              },
            ]}
          />
          {(['upcoming', 'past'] as const).map((segment) => {
            const selected = tab === segment;
            const count = trips.filter((t) => t.status === segment).length;
            return (
              <Pressable
                key={segment}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    void Haptics.selectionAsync();
                  }
                  setTab(segment);
                }}
                accessibilityRole="tab"
                accessibilityLabel={segment === 'upcoming' ? `Upcoming trips (${count})` : `Past trips (${count})`}
                accessibilityState={{ selected }}
                style={styles.segmentButton}
              >
                <AppText
                  variant="label"
                  color={selected ? 'primary' : 'secondary'}
                >
                  {segment === 'upcoming' ? `Upcoming (${count})` : `Past (${count})`}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.md,
          paddingBottom: spacing.xxl,
          gap: spacing.md,
        }}
      >
        {refreshing ? (
          <Animated.View
            entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
          >
            <BrandLoader size={20} caption="Updating trip planner..." />
          </Animated.View>
        ) : null}

        {tripError || deleteError ? (
          <ToastBanner
            visible
            type="error"
            durationMs={4500}
            message={deleteError ?? tripError ?? ''}
            onDismiss={() => setDeleteError(null)}
          />
        ) : null}

        {isLoading ? (
          <View style={{ gap: spacing.sm }}>
            <ListRowSkeleton />
            <ListRowSkeleton />
          </View>
        ) : filteredTrips.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              variant="trips"
              title={tab === 'upcoming' ? 'No upcoming trips planned' : 'No past journeys logged'}
              description={
                tab === 'upcoming'
                  ? 'Pick a destination, set dates, and build an unhurried day-by-day itinerary.'
                  : 'Completed trips appear here for looking back at your favorite routes.'
              }
              actionLabel={tab === 'upcoming' ? 'Plan a Trip' : 'Browse Destinations'}
              onAction={() => {
                if (tab === 'upcoming') {
                  setCreateVisible(true);
                } else {
                  router.push('/(tabs)/explore');
                }
              }}
            />
          </View>
        ) : (
          filteredTrips.map((trip, index) => (
            <Animated.View
              key={trip.id}
              entering={
                reducedMotion
                  ? undefined
                  : FadeInDown.delay(Math.min(index, 5) * 45).duration(240)
              }
              exiting={reducedMotion ? undefined : FadeOut.duration(160)}
              layout={reducedMotion ? undefined : LinearTransition.springify()}
            >
              <BaseCard
                onPress={() =>
                  router.push({ pathname: '/trips/[id]', params: { id: trip.id } })
                }
                radiusKey="md"
                elevation="md"
                accessibilityLabel={`Trip ${trip.title} to ${trip.destinationName}`}
              >
                <View style={styles.coverWrap}>
                  <AppImage
                    uri={trip.coverImage}
                    fallbackLabel={trip.destinationName}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={[styles.coverTopRow, { padding: spacing.sm }]}>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: 'rgba(15, 31, 46, 0.72)',
                          borderRadius: radius.full,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: 5,
                        },
                      ]}
                    >
                      <AppText variant="metadata" color="onPhoto">
                        {trip.itinerary.length} STOP{trip.itinerary.length === 1 ? '' : 'S'}
                      </AppText>
                    </View>

                    <Pressable
                      onPress={() => setTripToDelete(trip)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${trip.title}`}
                      style={[
                        styles.deleteBtn,
                        {
                          backgroundColor: 'rgba(250, 247, 242, 0.92)',
                          borderRadius: radius.full,
                        },
                      ]}
                    >
                      <Trash2
                        size={16}
                        color={colors.error}
                        strokeWidth={icons.strokeWidth}
                      />
                    </Pressable>
                  </View>
                </View>

                <View style={{ padding: spacing.md }}>
                  <AppText variant="metadata" color="accent">
                    {trip.destinationName}, {trip.country}
                  </AppText>
                  <AppText variant="h2" style={{ marginTop: 2 }}>
                    {trip.title}
                  </AppText>

                  <View style={[styles.metaRow, { marginTop: spacing.sm, gap: spacing.md }]}>
                    <View style={styles.metaItem}>
                      <Calendar size={14} color={colors.primary} strokeWidth={icons.strokeWidth} />
                      <AppText variant="caption" color="secondary" style={{ marginLeft: 5 }}>
                        {formatDateRange(trip.startDate, trip.endDate)}
                      </AppText>
                    </View>

                    <View style={styles.metaItem}>
                      <Users size={14} color={colors.primary} strokeWidth={icons.strokeWidth} />
                      <AppText variant="caption" color="secondary" style={{ marginLeft: 5 }}>
                        {trip.travelers} {trip.travelers === 1 ? 'traveler' : 'travelers'}
                      </AppText>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.cardFooter,
                      {
                        marginTop: spacing.md,
                        paddingTop: spacing.sm,
                        borderTopColor: colors.border,
                      },
                    ]}
                  >
                    <View>
                      <AppText variant="metadata" color="muted">
                        BUDGET
                      </AppText>
                      <AppText variant="price" color="brand">
                        {formatCurrency(trip.budgetTotal)}
                      </AppText>
                      {(() => {
                        const tripBooking = bookings.find(
                          (b) => b.tripId === trip.id && b.bookingStatus !== 'cancelled'
                        );
                        if (!tripBooking) return null;
                        const paid = tripBooking.paymentStatus === 'paid';
                        return (
                          <Badge
                            label={paid ? 'Payment Paid' : 'Payment Pending'}
                            variant={paid ? 'success' : 'warning'}
                            size="sm"
                            style={{ marginTop: 4 }}
                          />
                        );
                      })()}
                    </View>

                    <View style={styles.openItinerary}>
                      <AppText variant="label" color="brand">
                        Open Itinerary
                      </AppText>
                      <ChevronRight
                        size={icons.sizes.sm}
                        color={colors.primary}
                        strokeWidth={icons.strokeWidth}
                      />
                    </View>
                  </View>
                </View>
              </BaseCard>
            </Animated.View>
          ))
        )}
      </ScrollView>

      <CreateTripSheet
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
        onCreated={(created) => {
          setTab('upcoming');
          setShowConfetti(true);
          setTimeout(() => {
            router.push({ pathname: '/trips/[id]', params: { id: created.id } });
          }, 520);
        }}
      />

      <CelebrationOverlay
        visible={showConfetti}
        onFinish={() => setShowConfetti(false)}
      />

      <ConfirmSheet
        visible={Boolean(tripToDelete)}
        onClose={() => setTripToDelete(null)}
        title="Delete Trip?"
        message={`Remove "${tripToDelete?.title ?? ''}" and its itinerary items from your Wanderly account?`}
        confirmLabel="Delete Trip"
        destructive
        onConfirm={() => {
          if (tripToDelete) {
            const targetId = tripToDelete.id;
            setDeleteError(null);
            void deleteTrip(targetId).catch((err) => {
              setDeleteError(
                err instanceof Error ? err.message : 'Unable to delete trip.'
              );
            });
          }
          setTripToDelete(null);
        }}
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  segmentWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    position: 'relative',
  },
  segmentPill: {
    position: 'absolute',
    top: 4,
    left: 4,
    bottom: 4,
  },
  segmentButton: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  coverWrap: {
    height: 146,
    width: '100%',
    position: 'relative',
  },
  coverTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {},
  deleteBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  openItinerary: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
