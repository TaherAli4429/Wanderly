import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCheck,
  Compass,
  Heart,
  Tag,
  Trash2,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  LinearTransition,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/brand/BrandLoader';
import { EmptyState } from '@/components/brand/EmptyState';
import { BaseCard } from '@/components/cards/BaseCard';
import { AppText } from '@/components/common/AppText';
import { Badge } from '@/components/common/Badge';
import { IconButton } from '@/components/common/IconButton';
import { ListRowSkeleton } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useNotificationStore } from '@/store/useNotificationStore';
import { AppNotification, NotificationCategory } from '@/types';
import { formatRelativeDay } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; badgeVariant: 'primary' | 'accent' | 'warning' | 'success' }
> = {
  recommendation: { label: 'Discovery', badgeVariant: 'primary' },
  wishlist: { label: 'Wishlist', badgeVariant: 'accent' },
  promo: { label: 'Seasonal', badgeVariant: 'warning' },
  reminder: { label: 'Trip Reminder', badgeVariant: 'success' },
};

function SwipeableNotificationRow({
  item,
  index,
  onPress,
  onMarkRead,
  onDismiss,
}: {
  item: AppNotification;
  index: number;
  onPress: () => void;
  onMarkRead: () => void;
  onDismiss: () => void;
}) {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const reducedMotion = useReducedMotionPreference();
  const translateX = useSharedValue(0);
  const readTransition = useSharedValue(item.isRead ? 1 : 0);

  useEffect(() => {
    readTransition.set(
      reducedMotion
        ? item.isRead
          ? 1
          : 0
        : withTiming(item.isRead ? 1 : 0, {
            duration: motion.duration.normal,
            easing: motion.easing.standard,
          })
    );
  }, [item.isRead, motion.duration.normal, motion.easing.standard, readTransition, reducedMotion]);

  const pan = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .onUpdate((e) => {
      if (e.translationX < 0) {
        translateX.set(Math.max(e.translationX, -110));
      } else if (!item.isRead) {
        translateX.set(Math.min(e.translationX, 96));
      }
    })
    .onEnd((e) => {
      if (e.translationX < -76 || e.velocityX < -600) {
        translateX.set(
          withTiming(-280, { duration: motion.duration.fast }, () => {
            runOnJS(onDismiss)();
          })
        );
      } else if ((e.translationX > 66 || e.velocityX > 550) && !item.isRead) {
        translateX.set(withSpring(0, motion.spring.snappy));
        runOnJS(onMarkRead)();
      } else {
        translateX.set(withSpring(0, motion.spring.snappy));
      }
    });

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const unreadDotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - readTransition.value }],
    opacity: 1 - readTransition.value,
  }));

  const renderCategoryIcon = (category: NotificationCategory, isRead: boolean) => {
    const color = isRead ? colors.textMuted : colors.primary;
    switch (category) {
      case 'wishlist':
        return (
          <Heart
            size={icons.sizes.md}
            color={isRead ? colors.textMuted : colors.accent}
            strokeWidth={icons.strokeWidth}
          />
        );
      case 'promo':
        return <Tag size={icons.sizes.md} color={color} strokeWidth={icons.strokeWidth} />;
      case 'reminder':
        return <CalendarClock size={icons.sizes.md} color={color} strokeWidth={icons.strokeWidth} />;
      case 'recommendation':
      default:
        return <Compass size={icons.sizes.md} color={color} strokeWidth={icons.strokeWidth} />;
    }
  };

  const meta = CATEGORY_META[item.category];

  return (
    <Animated.View
      entering={
        reducedMotion
          ? undefined
          : FadeInDown.delay(Math.min(index, 5) * 45).duration(motion.duration.normal)
      }
      exiting={reducedMotion ? undefined : FadeOut.duration(160)}
      layout={reducedMotion ? undefined : LinearTransition.springify()}
      style={styles.swipeWrap}
    >
      {/* Left Swipe Action (Mark Read) & Right Swipe Action (Dismiss) */}
      <View style={styles.swipeBackdrops}>
        <View
          style={[
            styles.readBackdrop,
            {
              backgroundColor: colors.successSoft,
              borderRadius: radius.sm,
              paddingLeft: spacing.md,
            },
          ]}
        >
          <Check size={icons.sizes.md} color={colors.success} strokeWidth={icons.strokeWidth} />
        </View>
        <View
          style={[
            styles.dismissBackdrop,
            {
              backgroundColor: colors.errorSoft,
              borderRadius: radius.sm,
              paddingRight: spacing.md,
            },
          ]}
        >
          <Trash2 size={icons.sizes.md} color={colors.error} strokeWidth={icons.strokeWidth} />
        </View>
      </View>

      <GestureDetector gesture={pan}>
        <Animated.View style={slideStyle}>
          <BaseCard
            onPress={onPress}
            radiusKey="sm"
            elevation="sm"
            muted={!item.isRead}
            style={{
              padding: spacing.md,
              borderColor: item.isRead ? colors.border : colors.primary,
            }}
            accessibilityLabel={`${item.isRead ? 'Read' : 'Unread'} notification: ${item.title}`}
          >
            <View style={styles.row}>
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: item.isRead ? colors.surfaceMuted : colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.full,
                  },
                ]}
              >
                {renderCategoryIcon(item.category, item.isRead)}
              </View>

              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <View style={styles.metaLine}>
                  <Badge label={meta.label} variant={meta.badgeVariant} size="sm" dot={!item.isRead} />
                  <Animated.View
                    style={[
                      styles.unreadDot,
                      unreadDotStyle,
                      { backgroundColor: colors.accent },
                    ]}
                  />
                </View>

                <AppText
                  variant="bodySm"
                  weight="semibold"
                  style={{ marginTop: 6 }}
                >
                  {item.title}
                </AppText>

                <AppText
                  variant="bodySm"
                  color="secondary"
                  style={{ marginTop: 4 }}
                >
                  {item.message}
                </AppText>
              </View>

              <Pressable
                onPress={onDismiss}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Dismiss ${item.title}`}
                style={styles.dismissBtn}
              >
                <Trash2
                  size={15}
                  color={colors.textMuted}
                  strokeWidth={icons.strokeWidth}
                />
              </Pressable>
            </View>
          </BaseCard>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

export default function NotificationsScreen() {
  const { colors, spacing, icons, motion } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const notifications = useNotificationStore((s) => s.notifications);
  const isLoading = useNotificationStore((s) => s.isLoading);
  const notificationError = useNotificationStore((s) => s.errorMessage);
  const loadNotifications = useNotificationStore((s) => s.loadNotifications);
  const refresh = useNotificationStore((s) => s.refresh);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const deleteNotification = useNotificationStore((s) => s.deleteNotification);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const groupedSections = useMemo(() => {
    const order: ('Today' | 'Yesterday' | 'Earlier')[] = ['Today', 'Yesterday', 'Earlier'];
    const buckets: Record<'Today' | 'Yesterday' | 'Earlier', AppNotification[]> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };
    for (const item of notifications) {
      buckets[formatRelativeDay(item.createdAt)].push(item);
    }
    return order
      .filter((day) => buckets[day].length > 0)
      .map((day) => ({ day, items: buckets[day] }));
  }, [notifications]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const triggerMarkAllCascade = () => {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    void markAllAsRead();
  };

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
        <View style={styles.topBar}>
          <IconButton onPress={handleBack} accessibilityLabel="Back">
            <ArrowLeft size={icons.sizes.md} color={colors.textPrimary} strokeWidth={icons.strokeWidth} />
          </IconButton>

          <View style={styles.titleCenter}>
            <AppText variant="h2">Notifications</AppText>
            {unreadCount > 0 ? (
              <AppText variant="caption" color="accent">
                {unreadCount} unread
              </AppText>
            ) : null}
          </View>

          {unreadCount > 0 ? (
            <Pressable
              onPress={triggerMarkAllCascade}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel="Mark all notifications as read"
              style={styles.markAllBtn}
            >
              <CheckCheck size={icons.sizes.md} color={colors.primary} strokeWidth={icons.strokeWidth} />
            </Pressable>
          ) : (
            <View style={{ width: 44 }} />
          )}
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
            colors={[colors.primary, colors.accent]}
          />
        }
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.md,
          paddingBottom: Math.max(insets.bottom, spacing.xxl),
          gap: spacing.lg,
        }}
      >
        {refreshing ? (
          <Animated.View
            entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
          >
            <BrandLoader size={20} caption="Checking dispatches..." />
          </Animated.View>
        ) : null}

        {notificationError ? (
          <ToastBanner
            visible
            type="error"
            durationMs={4500}
            message={notificationError}
            onDismiss={() => {}}
          />
        ) : null}

        {isLoading ? (
          <View style={{ gap: spacing.sm }}>
            <ListRowSkeleton />
            <ListRowSkeleton />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              variant="notifications"
              title="You're all caught up"
              description="Trip reminders, wishlist updates, and new editorial dispatches will appear here."
              actionLabel="Discover Places"
              onAction={() => router.replace('/(tabs)/explore')}
            />
          </View>
        ) : (
          groupedSections.map((section) => (
            <View key={section.day}>
              <AppText variant="label" color="muted" style={{ marginBottom: spacing.xs }}>
                {section.day}
              </AppText>
              <Animated.View
                layout={reducedMotion ? undefined : LinearTransition.springify()}
                style={{ gap: spacing.sm }}
              >
                {section.items.map((item, idx) => (
                  <SwipeableNotificationRow
                    key={item.id}
                    item={item}
                    index={idx}
                    onPress={() => {
                      if (!item.isRead) markAsRead(item.id);
                      if (item.destinationId) {
                        router.push({
                          pathname: '/destination/[id]',
                          params: { id: item.destinationId },
                        });
                      }
                    }}
                    onMarkRead={() => markAsRead(item.id)}
                    onDismiss={() => deleteNotification(item.id)}
                  />
                ))}
              </Animated.View>
            </View>
          ))
        )}
      </ScrollView>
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleCenter: {
    alignItems: 'center',
  },
  markAllBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  swipeWrap: {
    position: 'relative',
  },
  swipeBackdrops: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
  },
  readBackdrop: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  dismissBackdrop: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
  },
  dismissBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
});
