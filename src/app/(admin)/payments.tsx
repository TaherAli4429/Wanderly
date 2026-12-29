import { useFocusEffect } from 'expo-router';
import { Banknote, CheckCircle2, Clock } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/brand/EmptyState';
import { Button } from '@/components/buttons/Button';
import { BaseCard } from '@/components/cards/BaseCard';
import { Chip } from '@/components/cards/Chip';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { ListRowSkeleton } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { ConfirmSheet } from '@/components/modals/ConfirmSheet';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useBookingStore } from '@/store/useBookingStore';
import { AdminBooking, PaymentStatus } from '@/types';
import { formatCurrency, formatDisplayDate } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type PaymentFilter = 'all' | PaymentStatus;

export default function AdminCashPaymentsScreen() {
  const { colors, spacing, icons } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();

  const bookings = useBookingStore((s) => s.adminBookings);
  const isLoading = useBookingStore((s) => s.isAdminLoading);
  const errorMessage = useBookingStore((s) => s.errorMessage);
  const loadBookings = useBookingStore((s) => s.loadAdminBookings);
  const loadStats = useBookingStore((s) => s.loadAdminDashboardStats);
  const confirmCashPayment = useBookingStore((s) => s.confirmCashPayment);

  const [filter, setFilter] = useState<PaymentFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<AdminBooking | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const refreshData = useCallback(
    async (activeFilter: PaymentFilter) => {
      await Promise.all([
        loadBookings(activeFilter === 'all' ? undefined : activeFilter),
        loadStats(),
      ]);
    },
    [loadBookings, loadStats]
  );

  useFocusEffect(
    useCallback(() => {
      void refreshData(filter);
    }, [filter, refreshData])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshData(filter);
    setRefreshing(false);
  };

  const handleConfirmCash = async () => {
    if (!selected) return;
    setConfirming(true);
    setActionError(null);
    try {
      const updated = await confirmCashPayment(selected.id);
      setToast(
        `Cash received confirmed for ${updated.bookingReference}. Status: PAID.`
      );
      setSelected(null);
      await refreshData(filter);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to confirm cash payment.'
      );
      setSelected(null);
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
        <AppText variant="h1">Cash Payments</AppText>
        <View style={[styles.chipsRow, { marginTop: spacing.sm, gap: spacing.xs }]}>
          <Chip
            label="All"
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
          />
          <Chip
            label="Pending"
            selected={filter === 'pending'}
            onPress={() => setFilter('pending')}
          />
          <Chip
            label="Paid"
            selected={filter === 'paid'}
            onPress={() => setFilter('paid')}
          />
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
            title={
              filter === 'pending'
                ? 'No pending COD payments'
                : filter === 'paid'
                  ? 'No paid payments yet'
                  : 'No payments found'
            }
            description="Cash on Delivery booking payments appear here."
          />
        ) : (
          bookings.map((booking) => {
            const isPaid = booking.paymentStatus === 'paid';
            const isCompleted = booking.bookingStatus === 'completed';

            return (
              <BaseCard
                key={booking.id}
                radiusKey="md"
                elevation="sm"
                style={{ padding: spacing.md, gap: spacing.xs }}
              >
                <View style={styles.rowBetween}>
                  <AppText variant="caption" color="muted">
                    {booking.bookingReference}
                  </AppText>
                  <Badge
                    label={isPaid ? 'PAID' : 'PENDING'}
                    variant={isPaid ? 'success' : 'warning'}
                    size="sm"
                  />
                </View>

                <AppText variant="h3" numberOfLines={1}>
                  {booking.customerName}
                </AppText>
                <AppText variant="bodySm" color="secondary" numberOfLines={1}>
                  {booking.destinationName}, {booking.country} • Cash on Delivery
                </AppText>

                <View
                  style={[
                    styles.cardFooter,
                    {
                      marginTop: spacing.xs,
                      paddingTop: spacing.sm,
                      borderTopColor: colors.border,
                    },
                  ]}
                >
                  <View>
                    <AppText variant="caption" color="muted">
                      {isCompleted ? 'Trip Completed' : 'Awaiting Completion'}
                    </AppText>
                    <AppText variant="price" color="brand">
                      {formatCurrency(booking.totalAmount)}
                    </AppText>
                  </View>

                  {isPaid ? (
                    <View style={styles.statusRow}>
                      <CheckCircle2
                        size={16}
                        color={colors.success}
                        strokeWidth={icons.strokeWidth}
                      />
                      <AppText variant="caption" color="success" style={{ marginLeft: 4 }}>
                        {booking.cashReceivedAt
                          ? `Paid ${formatDisplayDate(booking.cashReceivedAt)}`
                          : 'Paid'}
                      </AppText>
                    </View>
                  ) : !isCompleted ? (
                    <View style={styles.statusRow}>
                      <Clock
                        size={14}
                        color={colors.warning}
                        strokeWidth={icons.strokeWidth}
                      />
                      <AppText variant="caption" color="warning" style={{ marginLeft: 4 }}>
                        Complete trip first
                      </AppText>
                    </View>
                  ) : null}
                </View>

                {isCompleted && !isPaid ? (
                  <View style={{ marginTop: spacing.xs }}>
                    <Button
                      label="Confirm Cash Received"
                      variant="primary"
                      size="md"
                      fullWidth
                      leftIcon={
                        <Banknote
                          size={16}
                          color={colors.onPrimary}
                          strokeWidth={icons.strokeWidth}
                        />
                      }
                      onPress={() => setSelected(booking)}
                    />
                  </View>
                ) : null}
              </BaseCard>
            );
          })
        )}
      </ScrollView>

      <ConfirmSheet
        visible={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Confirm Cash Received?"
        message={
          selected
            ? `Mark ${formatCurrency(selected.totalAmount)} from ${selected.customerName} (${selected.bookingReference}) as PAID?`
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
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
