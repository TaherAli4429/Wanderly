import { router, useFocusEffect } from 'expo-router';
import {
  Banknote,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  IndianRupee,
} from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { ListRowSkeleton, SkeletonBox } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuthStore } from '@/store/useAuthStore';
import { useBookingStore } from '@/store/useBookingStore';
import { formatCurrency, formatDateRange } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

export default function AdminDashboardScreen() {
  const { colors, radius, spacing, icons } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();

  const user = useAuthStore((s) => s.user);
  const stats = useBookingStore((s) => s.adminStats);
  const bookings = useBookingStore((s) => s.adminBookings);
  const isStatsLoading = useBookingStore((s) => s.isStatsLoading);
  const isAdminLoading = useBookingStore((s) => s.isAdminLoading);
  const errorMessage = useBookingStore((s) => s.errorMessage);
  const loadStats = useBookingStore((s) => s.loadAdminDashboardStats);
  const loadBookings = useBookingStore((s) => s.loadAdminBookings);

  const [refreshing, setRefreshing] = useState(false);
  const [dismissedError, setDismissedError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadStats(), loadBookings()]);
  }, [loadBookings, loadStats]);

  useFocusEffect(
    useCallback(() => {
      void refreshAll();
    }, [refreshAll])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  const pendingBookings = bookings
    .filter((b) => b.paymentStatus === 'pending' && b.bookingStatus !== 'cancelled')
    .slice(0, 4);

  const summaryCards = [
    {
      id: 'total',
      label: 'Total Bookings',
      value: String(stats?.totalBookings ?? 0),
      Icon: ClipboardList,
      tint: colors.primary,
      bg: colors.primarySoft,
      onPress: () => router.push('/(admin)/bookings'),
    },
    {
      id: 'pending',
      label: 'Pending COD',
      value: String(stats?.pendingCodPayments ?? 0),
      Icon: Clock,
      tint: colors.warning,
      bg: colors.warningSoft,
      onPress: () => router.push('/(admin)/payments'),
    },
    {
      id: 'paid',
      label: 'Paid Payments',
      value: String(stats?.paidPayments ?? 0),
      Icon: CheckCircle2,
      tint: colors.success,
      bg: colors.successSoft,
      onPress: () => router.push('/(admin)/payments'),
    },
    {
      id: 'collected',
      label: 'Cash Collected',
      value: formatCurrency(stats?.totalCashCollected ?? 0),
      Icon: IndianRupee,
      tint: colors.success,
      bg: colors.successSoft,
      onPress: () => router.push('/(admin)/payments'),
    },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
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
          paddingTop: insets.top + spacing.sm,
          paddingHorizontal: horizontalPadding,
          paddingBottom: spacing.xxl,
          gap: spacing.lg,
        }}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <AppText variant="label" color="brand">
              Admin Console
            </AppText>
            <AppText variant="h1">Dashboard</AppText>
            <AppText variant="bodySm" color="secondary" numberOfLines={1}>
              {user?.fullName ?? 'Administrator'}
            </AppText>
          </View>
          <Badge label="ADMIN" variant="primary" size="md" />
        </View>

        {errorMessage && errorMessage !== dismissedError ? (
          <ToastBanner
            visible
            type="error"
            message={errorMessage}
            onDismiss={() => setDismissedError(errorMessage)}
          />
        ) : null}

        {/* 4 Summary Stat Cards from PostgreSQL */}
        {isStatsLoading && !stats ? (
          <View style={[styles.grid, { gap: spacing.sm }]}>
            <View style={styles.gridItem}><SkeletonBox height={106} /></View>
            <View style={styles.gridItem}><SkeletonBox height={106} /></View>
            <View style={styles.gridItem}><SkeletonBox height={106} /></View>
            <View style={styles.gridItem}><SkeletonBox height={106} /></View>
          </View>
        ) : (
          <View style={[styles.grid, { gap: spacing.sm }]}>
            {summaryCards.map((card) => {
              const Icon = card.Icon;
              return (
                <View key={card.id} style={styles.gridItem}>
                  <BaseCard
                    onPress={card.onPress}
                    radiusKey="md"
                    elevation="sm"
                    style={{ padding: spacing.md, gap: spacing.xs }}
                    accessibilityLabel={`${card.label}: ${card.value}`}
                  >
                    <View
                      style={[
                        styles.iconCircle,
                        { backgroundColor: card.bg, borderRadius: radius.sm },
                      ]}
                    >
                      <Icon size={18} color={card.tint} strokeWidth={icons.strokeWidth} />
                    </View>
                    <AppText variant="caption" color="secondary" numberOfLines={1}>
                      {card.label}
                    </AppText>
                    <AppText
                      variant="h2"
                      numberOfLines={1}
                      style={{ color: card.id === 'pending' ? colors.warning : card.id === 'paid' || card.id === 'collected' ? colors.success : colors.textPrimary }}
                    >
                      {card.value}
                    </AppText>
                  </BaseCard>
                </View>
              );
            })}
          </View>
        )}

        {/* Recent Pending COD Payments */}
        <View style={{ gap: spacing.sm }}>
          <View style={styles.sectionHeader}>
            <View style={styles.titleLeft}>
              <Banknote size={18} color={colors.warning} strokeWidth={icons.strokeWidth} />
              <AppText variant="h3" style={{ marginLeft: 8 }}>
                Pending COD Payments
              </AppText>
            </View>
            <Pressable
              onPress={() => router.push('/(admin)/payments')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="View all cash payments"
              style={styles.viewAll}
            >
              <AppText variant="bodySm" color="brand" weight="semibold">
                Manage
              </AppText>
              <ChevronRight size={15} color={colors.primary} strokeWidth={icons.strokeWidth} />
            </Pressable>
          </View>

          {isAdminLoading && bookings.length === 0 ? (
            <View style={{ gap: spacing.sm }}>
              <ListRowSkeleton />
              <ListRowSkeleton />
            </View>
          ) : pendingBookings.length === 0 ? (
            <BaseCard radiusKey="md" elevation="none" muted style={{ padding: spacing.md }}>
              <AppText variant="bodySm" color="secondary">
                No pending Cash on Delivery payments right now.
              </AppText>
            </BaseCard>
          ) : (
            pendingBookings.map((booking) => (
              <BaseCard
                key={booking.id}
                onPress={() => router.push('/(admin)/payments')}
                radiusKey="md"
                elevation="sm"
                style={{ padding: spacing.md, gap: 4 }}
              >
                <View style={styles.rowBetween}>
                  <AppText variant="caption" color="muted">
                    {booking.bookingReference}
                  </AppText>
                  <Badge label="PENDING" variant="warning" size="sm" />
                </View>
                <View style={styles.rowBetween}>
                  <AppText variant="h3" numberOfLines={1} style={{ flex: 1, paddingRight: 8 }}>
                    {booking.customerName}
                  </AppText>
                  <AppText variant="price" color="brand">
                    {formatCurrency(booking.totalAmount)}
                  </AppText>
                </View>
                <AppText variant="caption" color="secondary" numberOfLines={1}>
                  {booking.destinationName} • {formatDateRange(booking.startDate, booking.endDate)} •{' '}
                  {booking.bookingStatus === 'completed' ? 'Trip Completed' : 'Confirmed'}
                </AppText>
              </BaseCard>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    width: '48%',
    flexGrow: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAll: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
