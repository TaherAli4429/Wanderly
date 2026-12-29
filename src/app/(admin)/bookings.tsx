import { useFocusEffect } from 'expo-router';
import { Calendar, ChevronRight, Mail, MapPin, Users } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/brand/EmptyState';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { ListRowSkeleton } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { ConfirmSheet } from '@/components/modals/ConfirmSheet';
import { AdminBookingDetailSheet } from '@/features/admin/AdminBookingDetailSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useBookingStore } from '@/store/useBookingStore';
import { AdminBooking } from '@/types';
import { formatCurrency, formatDateRange } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

export default function AdminBookingsScreen() {
  const { colors, spacing, icons } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();

  const bookings = useBookingStore((s) => s.adminBookings);
  const isLoading = useBookingStore((s) => s.isAdminLoading);
  const errorMessage = useBookingStore((s) => s.errorMessage);
  const loadBookings = useBookingStore((s) => s.loadAdminBookings);
  const confirmCashPayment = useBookingStore((s) => s.confirmCashPayment);

  const [refreshing, setRefreshing] = useState(false);
  const [detailBooking, setDetailBooking] = useState<AdminBooking | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminBooking | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void loadBookings();
    }, [loadBookings])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadBookings();
    setRefreshing(false);
  };

  const handleConfirmCash = async () => {
    if (!confirmTarget) return;
    setConfirming(true);
    setActionError(null);
    try {
      const updated = await confirmCashPayment(confirmTarget.id);
      setToast(`${updated.bookingReference} marked PAID.`);
      setConfirmTarget(null);
      await loadBookings();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to confirm cash payment.'
      );
      setConfirmTarget(null);
    } finally {
      setConfirming(false);
    }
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
        <AppText variant="h1">Bookings</AppText>
        <AppText variant="caption" color="secondary">
          {bookings.length} total customer booking{bookings.length === 1 ? '' : 's'}
        </AppText>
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
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.md,
          paddingBottom: spacing.xxl,
          gap: spacing.sm,
          flexGrow: 1,
        }}
      >
        {toast ? (
          <ToastBanner visible type="success" message={toast} onDismiss={() => setToast(null)} />
        ) : null}
        {errorMessage || actionError ? (
          <ToastBanner
            visible
            type="error"
            message={actionError ?? errorMessage ?? ''}
            onDismiss={() => setActionError(null)}
          />
        ) : null}

        {isLoading && bookings.length === 0 ? (
          <View style={{ gap: spacing.sm }}>
            <ListRowSkeleton />
            <ListRowSkeleton />
            <ListRowSkeleton />
          </View>
        ) : bookings.length === 0 ? (
          <EmptyState
            variant="trips"
            title="No customer bookings yet"
            description="Customer Cash on Delivery bookings will appear here."
          />
        ) : (
          bookings.map((booking) => {
            const isPaid = booking.paymentStatus === 'paid';
            return (
              <BaseCard
                key={booking.id}
                onPress={() => setDetailBooking(booking)}
                radiusKey="md"
                elevation="sm"
                style={{ padding: spacing.md, gap: spacing.xs }}
                accessibilityLabel={`Booking ${booking.bookingReference} by ${booking.customerName}`}
              >
                <View style={styles.rowBetween}>
                  <AppText variant="caption" color="muted">
                    {booking.bookingReference}
                  </AppText>
                  <View style={[styles.badgeRow, { gap: 6 }]}>
                    <Badge
                      label={
                        booking.bookingStatus === 'completed'
                          ? 'Completed'
                          : booking.bookingStatus === 'cancelled'
                            ? 'Cancelled'
                            : 'Confirmed'
                      }
                      variant={booking.bookingStatus === 'completed' ? 'primary' : 'neutral'}
                      size="sm"
                    />
                    <Badge
                      label={isPaid ? 'PAID' : 'PENDING'}
                      variant={isPaid ? 'success' : 'warning'}
                      size="sm"
                    />
                  </View>
                </View>

                <AppText variant="h3" numberOfLines={1}>
                  {booking.customerName}
                </AppText>

                <View style={styles.metaLine}>
                  <Mail size={13} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                  <AppText variant="caption" color="secondary" numberOfLines={1} style={{ marginLeft: 5 }}>
                    {booking.customerEmail}
                  </AppText>
                </View>

                <View style={styles.metaLine}>
                  <MapPin size={13} color={colors.primary} strokeWidth={icons.strokeWidth} />
                  <AppText variant="caption" color="secondary" numberOfLines={1} style={{ marginLeft: 5 }}>
                    {booking.destinationName}, {booking.country}
                  </AppText>
                </View>

                <View style={styles.metaWrap}>
                  <View style={styles.metaLine}>
                    <Calendar size={13} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                    <AppText variant="caption" color="muted" style={{ marginLeft: 5 }}>
                      {formatDateRange(booking.startDate, booking.endDate)}
                    </AppText>
                  </View>
                  <View style={styles.metaLine}>
                    <Users size={13} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                    <AppText variant="caption" color="muted" style={{ marginLeft: 5 }}>
                      {booking.travelers} {booking.travelers === 1 ? 'traveller' : 'travellers'}
                    </AppText>
                  </View>
                </View>

                <View
                  style={[
                    styles.cardFooter,
                    { marginTop: 4, paddingTop: spacing.xs, borderTopColor: colors.border },
                  ]}
                >
                  <AppText variant="price" color="brand">
                    {formatCurrency(booking.totalAmount)}
                  </AppText>
                  <View style={styles.metaLine}>
                    <AppText variant="caption" color="brand" weight="semibold">
                      Details
                    </AppText>
                    <ChevronRight size={15} color={colors.primary} strokeWidth={icons.strokeWidth} />
                  </View>
                </View>
              </BaseCard>
            );
          })
        )}
      </ScrollView>

      <AdminBookingDetailSheet
        booking={detailBooking}
        onClose={() => setDetailBooking(null)}
        onRequestConfirmCash={(b) => setConfirmTarget(b)}
      />

      <ConfirmSheet
        visible={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Confirm Cash Received?"
        message={
          confirmTarget
            ? `Confirm ${formatCurrency(confirmTarget.totalAmount)} received in cash from ${confirmTarget.customerName} (${confirmTarget.bookingReference})? Payment status will change to PAID.`
            : ''
        }
        confirmLabel="Confirm Paid"
        isLoading={confirming}
        onConfirm={() => {
          void handleConfirmCash();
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
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cardFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
