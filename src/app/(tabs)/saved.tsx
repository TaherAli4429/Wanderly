import { router } from 'expo-router';
import { ArrowUpDown } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLoader } from '@/components/brand/BrandLoader';
import { EmptyState } from '@/components/brand/EmptyState';
import { Chip } from '@/components/cards/Chip';
import { AppText } from '@/components/common/AppText';
import { ListRowSkeleton } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { SearchPill } from '@/components/inputs/SearchPill';
import { CATEGORIES } from '@/constants/app';
import { CategoryIcon } from '@/features/home/CategoryIcon';
import { WishlistCard } from '@/features/wishlist/WishlistCard';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference';
import { useDestinationStore } from '@/store/useDestinationStore';
import { useWishlistStore } from '@/store/useWishlistStore';
import { DestinationCategory } from '@/types';
import { useResponsive } from '@/utils/responsive';

type WishlistSort = 'saved' | 'price_asc' | 'rating';

export default function SavedScreen() {
  const { colors, radius, spacing, icons, motion } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const reducedMotion = useReducedMotionPreference();

  const destinations = useDestinationStore((s) => s.destinations);
  const savedIds = useWishlistStore((s) => s.savedIds);
  const isLoading = useWishlistStore((s) => s.isLoading);
  const wishlistError = useWishlistStore((s) => s.errorMessage);
  const refresh = useWishlistStore((s) => s.refresh);
  const removeFavorite = useWishlistStore((s) => s.removeFavorite);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DestinationCategory>('All');
  const [sortBy, setSortBy] = useState<WishlistSort>('saved');
  const [refreshing, setRefreshing] = useState(false);

  const savedDestinations = useMemo(
    () =>
      savedIds
        .map((id) => destinations.find((d) => d.id === id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [destinations, savedIds]
  );

  const visibleCategories = useMemo(() => {
    const present = new Set(savedDestinations.map((d) => d.category));
    return CATEGORIES.filter((c) => c.id === 'All' || present.has(c.id));
  }, [savedDestinations]);

  const filteredSaved = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = savedDestinations.filter((dest) => {
      if (selectedCategory !== 'All' && dest.category !== selectedCategory) {
        return false;
      }
      if (q.length > 0) {
        const text = `${dest.name} ${dest.country} ${dest.category} ${(dest.tags ?? []).join(' ')}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => a.pricePerPerson - b.pricePerPerson);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [query, savedDestinations, selectedCategory, sortBy]);

  const sortLabel =
    sortBy === 'saved' ? 'Recently Saved' : sortBy === 'price_asc' ? 'Lowest Price' : 'Top Rated';

  const cycleSort = () => {
    setSortBy((prev) =>
      prev === 'saved' ? 'price_asc' : prev === 'price_asc' ? 'rating' : 'saved'
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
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
            <View style={styles.titleCountRow}>
              <AppText variant="h1">Saved Places</AppText>
              {savedDestinations.length > 0 ? (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: colors.accentSoft,
                      borderRadius: radius.full,
                      marginLeft: spacing.xs,
                      paddingHorizontal: spacing.xs,
                      paddingVertical: 2,
                    },
                  ]}
                >
                  <AppText variant="caption" color="accent">
                    {savedDestinations.length}
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>

          {savedDestinations.length > 0 ? (
            <Pressable
              onPress={cycleSort}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Sort wishlist by ${sortLabel}`}
              style={[
                styles.sortPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.sm,
                },
              ]}
            >
              <ArrowUpDown size={13} color={colors.primary} strokeWidth={icons.strokeWidth} />
              <AppText variant="caption" color="primary" style={{ marginLeft: 5 }}>
                {sortLabel}
              </AppText>
            </Pressable>
          ) : null}
        </View>

        {savedDestinations.length > 0 ? (
          <>
            <View style={{ marginTop: spacing.sm }}>
              <SearchPill
                value={query}
                onChangeText={setQuery}
                placeholder="Filter saved destinations..."
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs, paddingTop: spacing.sm }}
            >
              {visibleCategories.map((cat) => {
                const selected = selectedCategory === cat.id;
                return (
                  <Chip
                    key={cat.id}
                    label={cat.label}
                    selected={selected}
                    onPress={() => setSelectedCategory(cat.id)}
                    icon={
                      <CategoryIcon
                        category={cat.id}
                        color={selected ? colors.onPhoto : colors.primary}
                        size={icons.sizes.sm}
                      />
                    }
                  />
                );
              })}
            </ScrollView>
          </>
        ) : null}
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
        }}
      >
        {refreshing ? (
          <Animated.View
            entering={reducedMotion ? undefined : FadeIn.duration(motion.duration.fast)}
            style={{ marginBottom: spacing.md }}
          >
            <BrandLoader size={20} caption="Refreshing wishlist..." />
          </Animated.View>
        ) : null}

        {wishlistError ? (
          <View style={{ marginBottom: spacing.md }}>
            <ToastBanner
              visible
              type="error"
              durationMs={4500}
              message={wishlistError}
              onDismiss={() => {}}
            />
          </View>
        ) : null}

        {isLoading ? (
          <View style={{ gap: spacing.sm }}>
            <ListRowSkeleton />
            <ListRowSkeleton />
          </View>
        ) : savedDestinations.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              variant="wishlist"
              title="No saved destinations yet"
              description="Tap the heart on any editorial dispatch to collect places for your upcoming travels."
              actionLabel="Explore Destinations"
              onAction={() => router.push('/(tabs)/explore')}
            />
          </View>
        ) : filteredSaved.length === 0 ? (
          <EmptyState
            variant="search"
            title="No saved matches"
            description="Clear your wishlist search or category tab to view all saved destinations."
            actionLabel="Show All Saved"
            onAction={() => {
              setQuery('');
              setSelectedCategory('All');
            }}
          />
        ) : (
          <Animated.View
            layout={reducedMotion ? undefined : LinearTransition.springify()}
            style={{ gap: spacing.sm }}
          >
            <AppText variant="caption" color="muted">
              Swipe left or tap the heart to remove from your wishlist.
            </AppText>
            {filteredSaved.map((dest, index) => (
              <WishlistCard
                key={dest.id}
                destination={dest}
                index={index}
                onPress={() =>
                  router.push({ pathname: '/destination/[id]', params: { id: dest.id } })
                }
                onRemove={() => removeFavorite(dest.id)}
              />
            ))}
          </Animated.View>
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortPill: {
    minHeight: 38,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  countBadge: {},
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
});
