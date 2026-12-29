import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowLeft,
  Banknote,
  Calendar,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeInDown,
  FadeOut,
  LinearTransition,
  SharedValue,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/brand/EmptyState';
import { Button } from '@/components/buttons/Button';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { IconButton } from '@/components/common/IconButton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { CodCheckoutSheet } from '@/features/trips/CodCheckoutSheet';
import { ItineraryActivitySheet } from '@/features/trips/ItineraryActivitySheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useBookingStore } from '@/store/useBookingStore';
import { useDestinationStore } from '@/store/useDestinationStore';
import { useTripStore } from '@/store/useTripStore';
import { ItineraryActivity } from '@/types';
import { formatCurrency, formatDateRange, formatDisplayDate } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

function ScrollDrawnTimelineLine({
  scrollY,
  startOffset,
}: {
  scrollY: SharedValue<number>;
  startOffset: number;
}) {
  const { colors } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();

  const drawStyle = useAnimatedStyle(() => {
    if (reducedMotion) return { transform: [{ scaleY: 1 }] };
    const progress = interpolate(
      scrollY.value,
      [startOffset - 160, startOffset + 120],
      [0.2, 1],
      Extrapolation.CLAMP
    );
    return {
      transform: [{ scaleY: progress }],
    };
  });

  return (
    <View style={[styles.verticalLineTrack, { backgroundColor: colors.borderStrong }]}>
      <Animated.View
        style={[
          styles.verticalLineDraw,
          drawStyle,
          { backgroundColor: colors.primary },
        ]}
      />
    </View>
  );
}

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const trips = useTripStore((s) => s.trips);
  const bookings = useBookingStore((s) => s.bookings);
  const completeBooking = useBookingStore((s) => s.completeBooking);
  const destinations = useDestinationStore((s) => s.destinations);
  const addActivity = useTripStore((s) => s.addActivity);
  const updateActivity = useTripStore((s) => s.updateActivity);
  const deleteActivity = useTripStore((s) => s.deleteActivity);

  const trip = trips.find((t) => t.id === id);
  const tripBooking = bookings.find(
    (b) => b.tripId === id && b.bookingStatus !== 'cancelled'
  );
  const linkedDestination = trip?.destinationId
    ? destinations.find((d) => d.id === trip.destinationId)
    : undefined;

  const [sheetVisible, setSheetVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [completingBooking, setCompletingBooking] = useState(false);
  const [bookingToast, setBookingToast] = useState<string | null>(null);
  const [editingActivity, setEditingActivity] = useState<ItineraryActivity | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
    },
  });

  const routeProgressStyle = useAnimatedStyle(() => {
    const scaleX = interpolate(scrollY.value, [0, 420], [0.12, 1], Extrapolation.CLAMP);
    return { transform: [{ scaleX }] };
  });

  const groupedByDay = useMemo(() => {
    if (!trip) return [];
    const map = new Map<number, ItineraryActivity[]>();
    for (const act of trip.itinerary) {
      const list = map.get(act.day) ?? [];
      list.push(act);
      map.set(act.day, list);
    }
    return Array.from(map.entries())
      .sort(([dayA], [dayB]) => dayA - dayB)
      .map(([day, items]) => ({
        day,
        items: [...items].sort((a, b) => a.time.localeCompare(b.time)),
      }));
  }, [trip]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/trips');
    }
  };

  if (!trip) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={{ padding: horizontalPadding }}>
          <IconButton onPress={handleBack} accessibilityLabel="Back to trips">
            <ArrowLeft size={icons.sizes.md} color={colors.textPrimary} strokeWidth={icons.strokeWidth} />
          </IconButton>
        </View>
        <EmptyState
          variant="trips"
          title="Trip not found"
          description="This itinerary may have been removed."
          actionLabel="Back to My Trips"
          onAction={() => router.replace('/(tabs)/trips')}
        />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, spacing.xxl),
        }}
      >
        {/* Editorial Cover */}
        <View style={styles.heroWrap}>
          <AppImage
            uri={trip.coverImage}
            fallbackLabel={trip.destinationName}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="none"
            style={[styles.heroScrim, { backgroundColor: 'rgba(11, 21, 32, 0.52)' }]}
          />

          <View
            style={[
              styles.heroOverlay,
              {
                paddingTop: insets.top + spacing.xs,
                paddingHorizontal: horizontalPadding,
                paddingBottom: spacing.xl,
              },
            ]}
          >
                <IconButton
              variant="translucent"
              onPress={handleBack}
              accessibilityLabel="Back to trips"
            >
              <ArrowLeft size={icons.sizes.md} color={colors.onPhoto} strokeWidth={icons.strokeWidth} />
            </IconButton>

            <View>
              <AppText variant="metadata" color="onPhotoAccent">
                {trip.destinationName}, {trip.country}
              </AppText>
              <AppText variant="h1" color="onPhoto" style={{ marginTop: 2 }}>
                {trip.title}
              </AppText>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: horizontalPadding, paddingTop: spacing.lg, gap: spacing.lg }}>
          {/* Summary Strip */}
          <BaseCard radiusKey="md" elevation="sm" muted style={{ padding: spacing.md }}>
            <View style={[styles.summaryGrid, { gap: spacing.md }]}>
              <View style={styles.summaryItem}>
                <Calendar size={16} color={colors.primary} strokeWidth={icons.strokeWidth} />
                <View style={{ marginLeft: spacing.xs }}>
                  <AppText variant="metadata" color="muted">
                    DATES
                  </AppText>
                  <AppText variant="caption">
                    {formatDateRange(trip.startDate, trip.endDate)}
                  </AppText>
                </View>
              </View>

              <View style={styles.summaryItem}>
                <Users size={16} color={colors.primary} strokeWidth={icons.strokeWidth} />
                <View style={{ marginLeft: spacing.xs }}>
                  <AppText variant="metadata" color="muted">
                    PARTY
                  </AppText>
                  <AppText variant="caption">
                    {trip.travelers} {trip.travelers === 1 ? 'traveler' : 'travelers'}
                  </AppText>
                </View>
              </View>

              <View style={styles.summaryItem}>
                <Wallet size={16} color={colors.accent} strokeWidth={icons.strokeWidth} />
                <View style={{ marginLeft: spacing.xs }}>
                  <AppText variant="metadata" color="muted">
                    BUDGET
                  </AppText>
                  <AppText variant="caption">{formatCurrency(trip.budgetTotal)}</AppText>
                </View>
              </View>
            </View>
          </BaseCard>

          {/* Cash on Delivery Booking & Payment Status */}
          <BaseCard radiusKey="md" elevation="sm" style={{ padding: spacing.md, gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Banknote size={18} color={colors.primary} strokeWidth={icons.strokeWidth} />
                <AppText variant="h3" style={{ marginLeft: spacing.xs }}>
                  Booking &amp; Payment
                </AppText>
              </View>
              {tripBooking ? (
                <Badge
                  label={tripBooking.paymentStatus === 'paid' ? 'Payment Paid' : 'Payment Pending'}
                  variant={tripBooking.paymentStatus === 'paid' ? 'success' : 'warning'}
                  size="sm"
                />
              ) : (
                <Badge label="Not Booked" variant="neutral" size="sm" />
              )}
            </View>

            {bookingToast ? (
              <ToastBanner
                visible
                type="success"
                message={bookingToast}
                onDismiss={() => setBookingToast(null)}
              />
            ) : null}

            {tripBooking ? (
              <View style={{ gap: spacing.xs }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="caption" color="muted">
                    Ref {tripBooking.bookingReference} • Cash on Delivery
                  </AppText>
                  <AppText variant="price" color="brand">
                    {formatCurrency(tripBooking.totalAmount)}
                  </AppText>
                </View>

                {tripBooking.paymentStatus === 'paid' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <CheckCircle2 size={15} color={colors.success} strokeWidth={icons.strokeWidth} />
                    <AppText variant="caption" color="success" style={{ marginLeft: 5 }}>
                      Cash received
                      {tripBooking.cashReceivedAt
                        ? ` on ${formatDisplayDate(tripBooking.cashReceivedAt)}`
                        : ''}
                    </AppText>
                  </View>
                ) : tripBooking.bookingStatus === 'completed' ? (
                  <AppText variant="caption" color="secondary">
                    Trip completed. Pay {formatCurrency(tripBooking.totalAmount)} in cash. Awaiting admin confirmation.
                  </AppText>
                ) : (
                  <Button
                    label="Mark Trip Completed"
                    variant="outline"
                    size="md"
                    status={completingBooking ? 'loading' : 'idle'}
                    disabled={completingBooking}
                    onPress={() => {
                      setCompletingBooking(true);
                      setActionError(null);
                      void completeBooking(tripBooking.id)
                        .then(() => {
                          setBookingToast('Trip completed. Pay cash for admin confirmation.');
                        })
                        .catch((err) => {
                          setActionError(
                            err instanceof Error ? err.message : 'Unable to update booking.'
                          );
                        })
                        .finally(() => setCompletingBooking(false));
                    }}
                  />
                )}
              </View>
            ) : (
              <View style={{ gap: spacing.sm }}>
                <AppText variant="bodySm" color="secondary">
                  Cash on Delivery • Payable amount:{' '}
                  {formatCurrency(
                    linkedDestination
                      ? linkedDestination.pricePerPerson * trip.travelers
                      : trip.budgetTotal
                  )}
                </AppText>
                <Button
                  label="Checkout (Cash on Delivery)"
                  variant="primary"
                  size="md"
                  disabled={!linkedDestination}
                  onPress={() => setCheckoutVisible(true)}
                />
              </View>
            )}
          </BaseCard>

          {/* Itinerary Header + Scroll-Driven Meridian Route Bar */}
          <View>
            <View style={styles.itineraryHeader}>
              <View style={{ flex: 1, paddingRight: spacing.xs }}>
                <AppText variant="metadata" color="muted">
                  MERIDIAN ROUTE
                </AppText>
                <AppText variant="h2" numberOfLines={1}>
                  Day-by-Day Itinerary
                </AppText>
              </View>

              <Button
                label="Add Activity"
                fullWidth={false}
                variant="primary"
                onPress={() => {
                  setEditingActivity(null);
                  setSheetVisible(true);
                }}
                leftIcon={
                  <Plus
                    size={icons.sizes.sm}
                    color={colors.onPrimary}
                    strokeWidth={icons.strokeWidth}
                  />
                }
              />
            </View>
            <View
              style={[
                styles.routeProgressTrack,
                { backgroundColor: colors.surfaceMuted, borderRadius: radius.full, marginTop: spacing.xs },
              ]}
            >
              <Animated.View
                style={[
                  styles.routeProgressFill,
                  routeProgressStyle,
                  { backgroundColor: colors.accent, borderRadius: radius.full },
                ]}
              />
            </View>
          </View>

          {groupedByDay.length === 0 ? (
            <EmptyState
              variant="trips"
              title="No activities scheduled yet"
              description="Add mornings, meals, or scenic stops to chart your daily journey."
              actionLabel="Add First Activity"
              onAction={() => {
                setEditingActivity(null);
                setSheetVisible(true);
              }}
            />
          ) : (
            <Animated.View
              layout={reducedMotion ? undefined : LinearTransition.springify()}
              style={{ gap: spacing.lg }}
            >
              {groupedByDay.map((group, groupIndex) => (
                <View key={`day_${group.day}`}>
                  <View style={[styles.dayBadgeRow, { marginBottom: spacing.sm }]}>
                    <View
                      style={[
                        styles.dayPill,
                        {
                          backgroundColor: colors.navyAnchor,
                          borderRadius: radius.full,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: 5,
                        },
                      ]}
                    >
                      <AppText variant="metadata" color="onPhoto">
                        DAY {group.day}
                      </AppText>
                    </View>
                    <View style={[styles.dayRule, { backgroundColor: colors.border }]} />
                  </View>

                  <View style={{ gap: spacing.sm }}>
                    {group.items.map((act, idx) => {
                      const isLast = idx === group.items.length - 1;
                      const scrollOffsetHint = groupIndex * 160 + idx * 80;
                      return (
                        <Animated.View
                          key={act.id}
                          entering={
                            reducedMotion
                              ? undefined
                              : FadeInDown.delay(Math.min(idx, 5) * 55).duration(motion.duration.normal)
                          }
                          exiting={reducedMotion ? undefined : FadeOut.duration(160)}
                          layout={
                            reducedMotion
                              ? undefined
                              : LinearTransition.springify()
                          }
                          style={styles.timelineRow}
                        >
                          {/* Meridian Journey Line Column (Draws on Scroll) */}
                          <View style={styles.timelineCol}>
                            <View
                              style={[
                                styles.nodeDot,
                                {
                                  borderColor: colors.primary,
                                  backgroundColor:
                                    idx === 0 ? colors.accent : colors.surface,
                                },
                              ]}
                            />
                            {!isLast ? (
                              <ScrollDrawnTimelineLine
                                scrollY={scrollY}
                                startOffset={scrollOffsetHint}
                              />
                            ) : null}
                          </View>

                          <View style={{ flex: 1, marginLeft: spacing.sm }}>
                            <BaseCard
                              radiusKey="md"
                              elevation="sm"
                              style={{ padding: spacing.md }}
                            >
                              <View style={styles.actHeader}>
                                <View style={styles.actMetaLeft}>
                                  <AppText variant="label" color="brand">
                                    {act.time}
                                  </AppText>
                                  <AppText
                                    variant="metadata"
                                    color="muted"
                                    style={{ marginLeft: spacing.xs }}
                                  >
                                    {act.category}
                                  </AppText>
                                </View>

                                <View style={styles.actActions}>
                                  <Pressable
                                    onPress={() => {
                                      setEditingActivity(act);
                                      setSheetVisible(true);
                                    }}
                                    hitSlop={6}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Edit ${act.title}`}
                                    style={styles.iconTouch}
                                  >
                                    <Pencil
                                      size={15}
                                      color={colors.textSecondary}
                                      strokeWidth={icons.strokeWidth}
                                    />
                                  </Pressable>
                                  <Pressable
                                    onPress={() => {
                                      setActionError(null);
                                      void deleteActivity(trip.id, act.id).catch((err) => {
                                        setActionError(
                                          err instanceof Error
                                            ? err.message
                                            : 'Unable to delete activity.'
                                        );
                                      });
                                    }}
                                    hitSlop={6}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Delete ${act.title}`}
                                    style={styles.iconTouch}
                                  >
                                    <Trash2
                                      size={15}
                                      color={colors.error}
                                      strokeWidth={icons.strokeWidth}
                                    />
                                  </Pressable>
                                </View>
                              </View>

                              <AppText variant="h3" style={{ marginTop: 4 }}>
                                {act.title}
                              </AppText>

                              <View style={[styles.locRow, { marginTop: 4 }]}>
                                <MapPin
                                  size={13}
                                  color={colors.textMuted}
                                  strokeWidth={icons.strokeWidth}
                                />
                                <AppText variant="caption" color="secondary" style={{ marginLeft: 4 }}>
                                  {act.location}
                                </AppText>
                              </View>

                              {act.notes ? (
                                <AppText
                                  variant="bodySmall"
                                  color="muted"
                                  style={{ marginTop: spacing.xs }}
                                >
                                  {act.notes}
                                </AppText>
                              ) : null}
                            </BaseCard>
                          </View>
                        </Animated.View>
                      );
                    })}
                  </View>
                </View>
              ))}
            </Animated.View>
          )}
        </View>
      </Animated.ScrollView>

      <CodCheckoutSheet
        visible={checkoutVisible}
        trip={trip}
        destination={linkedDestination}
        onClose={() => setCheckoutVisible(false)}
        onConfirmed={(created) => {
          setBookingToast(`Booking ${created.bookingReference} confirmed (Payment Pending).`);
        }}
      />

      <ItineraryActivitySheet
        visible={sheetVisible}
        initialActivity={editingActivity}
        defaultDay={groupedByDay.length > 0 ? groupedByDay[groupedByDay.length - 1].day : 1}
        onClose={() => {
          setSheetVisible(false);
          setEditingActivity(null);
        }}
        onSave={async (payload) => {
          setActionError(null);
          if (payload.id) {
            await updateActivity(trip.id, { ...payload, id: payload.id });
          } else {
            await addActivity(trip.id, payload);
          }
        }}
      />
      {actionError ? (
        <View style={{ position: 'absolute', bottom: Math.max(insets.bottom, 16), left: horizontalPadding, right: horizontalPadding }}>
          <ToastBanner
            visible
            type="error"
            durationMs={4000}
            message={actionError}
            onDismiss={() => setActionError(null)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  heroWrap: {
    height: 224,
    width: '100%',
    position: 'relative',
  },
  heroScrim: {
    ...StyleSheet.absoluteFill,
  },
  heroOverlay: {
    flex: 1,
    justifyContent: 'space-between',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itineraryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routeProgressTrack: {
    height: 3,
    width: '100%',
    overflow: 'hidden',
  },
  routeProgressFill: {
    flex: 1,
    transformOrigin: 'left center',
  },
  dayBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayPill: {},
  dayRule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    marginLeft: 12,
  },
  timelineRow: {
    flexDirection: 'row',
  },
  timelineCol: {
    width: 18,
    alignItems: 'center',
    paddingTop: 18,
  },
  nodeDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    borderWidth: 2,
  },
  verticalLineTrack: {
    width: 2,
    flex: 1,
    marginTop: 6,
    overflow: 'hidden',
  },
  verticalLineDraw: {
    flex: 1,
    transformOrigin: 'top center',
  },
  actHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconTouch: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
