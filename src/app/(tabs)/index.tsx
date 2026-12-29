import { router } from 'expo-router';
import { Bell, ChevronRight, MapPin, Moon, Sun, Sunrise, X } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/brand/EmptyState';
import { Chip } from '@/components/cards/Chip';
import { AppImage } from '@/components/common/AppImage';
import { AppText } from '@/components/common/AppText';
import { Avatar } from '@/components/common/Avatar';
import { IconButton } from '@/components/common/IconButton';
import { DestinationCardSkeleton, ListRowSkeleton } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { SearchPill } from '@/components/inputs/SearchPill';
import { CATEGORIES } from '@/constants/app';
import { CategoryIcon } from '@/features/home/CategoryIcon';
import { CollectionBentoRow } from '@/features/home/CollectionBentoRow';
import { ConciergePromoBanner } from '@/features/home/ConciergePromoBanner';
import { FeaturedSpotlightCard } from '@/features/home/FeaturedSpotlightCard';
import { PopularCard } from '@/features/home/PopularCard';
import { RecentlyViewedRow } from '@/features/home/RecentlyViewedRow';
import { RecommendedRowCard } from '@/features/home/RecommendedRowCard';
import { TrendingCarouselSection } from '@/features/home/TrendingCarouselSection';
import { useAppTheme } from '@/hooks/useAppTheme';
import { EDITORIAL_COLLECTIONS } from '@/mocks/collections';
import { useAuthStore } from '@/store/useAuthStore';
import { useDestinationStore } from '@/store/useDestinationStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { useWishlistStore } from '@/store/useWishlistStore';
import { Destination, DestinationCategory } from '@/types';
import { formatCurrency } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

const POPULAR_CARD_WIDTH = 196;
const POPULAR_GAP = 12;
const POPULAR_STEP = POPULAR_CARD_WIDTH + POPULAR_GAP;

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return { greeting: 'Good morning', PeriodIcon: Sunrise };
  if (hour < 18) return { greeting: 'Good afternoon', PeriodIcon: Sun };
  return { greeting: 'Good evening', PeriodIcon: Moon };
}

export default function HomeScreen() {
  const { colors, radius, spacing, icons, shadows } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, width } = useResponsive();

  const user = useAuthStore((s) => s.user);
  const destinations = useDestinationStore((s) => s.destinations);
  const recentlyViewedIds = useDestinationStore((s) => s.recentlyViewedIds);
  const isLoading = useDestinationStore((s) => s.isLoading);
  const errorMessage = useDestinationStore((s) => s.errorMessage);
  const loadDestinations = useDestinationStore((s) => s.loadDestinations);
  const setErrorForTest = useDestinationStore((s) => s.setErrorForTest);
  const setExploreCategory = useDestinationStore((s) => s.setCategory);
  const setExploreQuery = useDestinationStore((s) => s.setQuery);

  const savedIds = useWishlistStore((s) => s.savedIds);
  const toggleFavorite = useWishlistStore((s) => s.toggleFavorite);
  const unreadCount = useNotificationStore((s) => s.unreadCount);

  const [homeCategory, setHomeCategory] = useState<DestinationCategory>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [homeSearchText, setHomeSearchText] = useState('');

  const firstName = useMemo(
    () => user?.fullName?.split(' ')[0] || 'Traveler',
    [user?.fullName]
  );
  const { greeting, PeriodIcon } = useMemo(() => getTimeGreeting(), []);
  const trendingWidth = Math.min(Math.max(Math.round(width * 0.72), 248), 300);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const trendingList = useMemo(
    () => destinations.filter((d) => d.isTrending),
    [destinations]
  );

  const featuredDest = useMemo(
    () => destinations.find((d) => d.isFeatured) ?? destinations[0],
    [destinations]
  );

  const categoryFilteredPopular = useMemo(() => {
    const base =
      homeCategory === 'All'
        ? destinations
        : destinations.filter((d) => d.category === homeCategory);
    return [...base].sort((a, b) => b.popularityScore - a.popularityScore).slice(0, 8);
  }, [destinations, homeCategory]);

  const recentlyViewedList = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => destinations.find((d) => d.id === id))
        .filter((d): d is Destination => Boolean(d)),
    [destinations, recentlyViewedIds]
  );

  const recommendedList = useMemo(
    () => destinations.filter((d) => d.isRecommended).slice(0, 4),
    [destinations]
  );

  const instantMatches = useMemo(() => {
    const q = homeSearchText.trim().toLowerCase();
    if (!q) return trendingList.slice(0, 4);
    return destinations
      .filter((d) => {
        const hay = `${d.name} ${d.country} ${d.region} ${d.category} ${(d.tags ?? []).join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 4);
  }, [destinations, homeSearchText, trendingList]);

  const openDestination = useCallback((id: string) => {
    router.push({ pathname: '/destination/[id]', params: { id } });
  }, []);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      void toggleFavorite(id);
    },
    [toggleFavorite]
  );

  const jumpToExploreWithCategory = useCallback(
    (category: DestinationCategory) => {
      setExploreCategory(category);
      router.push('/(tabs)/explore');
    },
    [setExploreCategory]
  );

  const commitHomeSearchToExplore = useCallback(() => {
    setExploreQuery(homeSearchText.trim());
    setSearchExpanded(false);
    router.push('/(tabs)/explore');
  }, [homeSearchText, setExploreQuery]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDestinations(true);
    setRefreshing(false);
  }, [loadDestinations]);

  const handleOpenPlanner = useCallback(() => {
    router.push('/(tabs)/trips');
  }, []);

  const handleDismissError = useCallback(() => {
    setErrorForTest(null);
  }, [setErrorForTest]);

  const renderPopularItem = useCallback(
    ({ item }: ListRenderItemInfo<Destination>) => (
      <PopularCard
        destination={item}
        saved={savedSet.has(item.id)}
        width={POPULAR_CARD_WIDTH}
        onPress={openDestination}
        onToggleSave={handleToggleFavorite}
      />
    ),
    [handleToggleFavorite, openDestination, savedSet]
  );

  const popularKeyExtractor = useCallback((item: Destination) => item.id, []);

  const popularGetItemLayout = useCallback(
    (_: ArrayLike<Destination> | null | undefined, index: number) => ({
      length: POPULAR_STEP,
      offset: POPULAR_STEP * index,
      index,
    }),
    []
  );

  const popularSeparator = useCallback(() => <View style={{ width: POPULAR_GAP }} />, []);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
          paddingTop: insets.top + spacing.sm,
          paddingBottom: spacing.xxl,
        }}
      >
        {/* Greeting Header */}
        <View style={[styles.headerRow, { paddingHorizontal: horizontalPadding }]}>
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityRole="button"
            accessibilityLabel="Open your traveler profile"
            style={styles.profileGreet}
          >
            <Avatar uri={user?.profileImage} name={user?.fullName ?? 'Traveler'} size={44} />
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <View style={styles.greetingMeta}>
                <PeriodIcon size={13} color={colors.accent} strokeWidth={icons.strokeWidth} />
                <AppText variant="caption" color="muted" style={{ marginLeft: 5 }}>
                  {greeting}
                </AppText>
              </View>
              <AppText variant="h2" numberOfLines={1}>
                {firstName}
              </AppText>
            </View>
          </Pressable>

          <View style={styles.bellWrap}>
            <IconButton
              onPress={() => router.push('/notifications')}
              accessibilityLabel={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : 'Notifications'
              }
            >
              <Bell
                size={icons.sizes.md}
                color={colors.textPrimary}
                strokeWidth={icons.strokeWidth}
              />
            </IconButton>
            {unreadCount > 0 ? (
              <View
                pointerEvents="none"
                style={[
                  styles.notifBadge,
                  {
                    backgroundColor: colors.accent,
                    borderColor: colors.surface,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <AppText variant="caption" weight="semibold" style={{ color: colors.textInverse }}>
                  {unreadCount > 9 ? '9+' : String(unreadCount)}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>

        {/* Search */}
        <View style={{ paddingHorizontal: horizontalPadding, marginTop: spacing.md }}>
          {searchExpanded ? (
            <View
              style={[
                styles.expandedSearchCard,
                shadows.md,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderFocus,
                  borderRadius: radius.md,
                  padding: spacing.sm,
                },
              ]}
            >
              <View style={styles.expandedTopRow}>
                <View style={{ flex: 1 }}>
                  <SearchPill
                    value={homeSearchText}
                    expanded
                    autoFocus
                    onChangeText={setHomeSearchText}
                    onSubmitEditing={commitHomeSearchToExplore}
                    onPressFilter={commitHomeSearchToExplore}
                  />
                </View>
                <Pressable
                  onPress={() => setSearchExpanded(false)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Close search"
                  style={styles.closeExpandBtn}
                >
                  <X size={icons.sizes.md} color={colors.textMuted} strokeWidth={icons.strokeWidth} />
                </Pressable>
              </View>

              <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                {instantMatches.length === 0 ? (
                  <AppText variant="bodySm" color="secondary">
                    No matches for &ldquo;{homeSearchText}&rdquo;.
                  </AppText>
                ) : (
                  instantMatches.map((dest) => (
                    <Pressable
                      key={dest.id}
                      onPress={() => {
                        setSearchExpanded(false);
                        openDestination(dest.id);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${dest.name}, ${dest.country}`}
                      style={[styles.instantRow, { borderBottomColor: colors.border }]}
                    >
                      <AppImage
                        uri={dest.imageUrl}
                        blurhash={dest.blurhash}
                        fallbackLabel={dest.name}
                        sizePreset="thumb"
                        style={[styles.instantThumb, { borderRadius: radius.xs }]}
                      />
                      <View style={{ flex: 1, marginLeft: spacing.sm }}>
                        <AppText variant="body" weight="semibold" numberOfLines={1}>
                          {dest.name}, {dest.country}
                        </AppText>
                        <View style={styles.greetingMeta}>
                          <MapPin size={11} color={colors.accent} strokeWidth={icons.strokeWidth} />
                          <AppText variant="caption" color="secondary" style={{ marginLeft: 4 }}>
                            {dest.category} • {formatCurrency(dest.pricePerPerson)}
                          </AppText>
                        </View>
                      </View>
                      <ChevronRight
                        size={icons.sizes.sm}
                        color={colors.textMuted}
                        strokeWidth={icons.strokeWidth}
                      />
                    </Pressable>
                  ))
                )}

                <Pressable
                  onPress={commitHomeSearchToExplore}
                  accessibilityRole="button"
                  accessibilityLabel="Open Explore"
                  style={[
                    styles.exploreRedirect,
                    { backgroundColor: colors.primarySoft, borderRadius: radius.sm },
                  ]}
                >
                  <AppText variant="label" color="brand">
                    See all {destinations.length} places
                  </AppText>
                  <ChevronRight
                    size={icons.sizes.sm}
                    color={colors.primary}
                    strokeWidth={icons.strokeWidth}
                  />
                </Pressable>
              </View>
            </View>
          ) : (
            <SearchPill
              value=""
              readOnly
              placeholder="Search destinations"
              onPressPill={() => setSearchExpanded(true)}
              onPressFilter={() => router.push('/(tabs)/explore')}
            />
          )}
        </View>

        {errorMessage ? (
          <View style={{ paddingHorizontal: horizontalPadding, marginTop: spacing.md }}>
            <ToastBanner
              visible
              type="error"
              message={errorMessage}
              onDismiss={handleDismissError}
            />
          </View>
        ) : null}

        {/* Trending Carousel (Isolated state + FlatList) */}
        <View style={{ marginTop: spacing.lg }}>
          <View
            style={[
              styles.sectionHeader,
              { paddingHorizontal: horizontalPadding, marginBottom: spacing.sm },
            ]}
          >
            <AppText variant="h2">Trending</AppText>
            <Pressable
              onPress={() => jumpToExploreWithCategory('All')}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Explore all trending destinations"
              style={styles.seeAllBtn}
            >
              <AppText variant="bodySm" color="brand" weight="semibold">
                See All
              </AppText>
              <ChevronRight
                size={icons.sizes.sm}
                color={colors.primary}
                strokeWidth={icons.strokeWidth}
              />
            </Pressable>
          </View>

          {isLoading ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                gap: spacing.md,
              }}
            >
              <DestinationCardSkeleton width={trendingWidth} />
              <DestinationCardSkeleton width={trendingWidth} />
            </ScrollView>
          ) : (
            <TrendingCarouselSection
              items={trendingList}
              savedSet={savedSet}
              cardWidth={trendingWidth}
              horizontalPadding={horizontalPadding}
              onSelect={openDestination}
              onToggleSave={handleToggleFavorite}
            />
          )}
        </View>

        {/* Category Filter + Popular FlatList */}
        <View style={{ marginTop: spacing.xl }}>
          <View
            style={[
              styles.sectionHeader,
              { paddingHorizontal: horizontalPadding, marginBottom: spacing.sm },
            ]}
          >
            <AppText variant="h2">Explore</AppText>
            <Pressable
              onPress={() => jumpToExploreWithCategory(homeCategory)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`See all ${homeCategory} destinations`}
              style={styles.seeAllBtn}
            >
              <AppText variant="bodySm" color="brand" weight="semibold">
                See All
              </AppText>
              <ChevronRight
                size={icons.sizes.sm}
                color={colors.primary}
                strokeWidth={icons.strokeWidth}
              />
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: horizontalPadding,
              gap: spacing.xs,
            }}
          >
            {CATEGORIES.map((cat) => {
              const selected = homeCategory === cat.id;
              return (
                <Chip
                  key={cat.id}
                  label={cat.label}
                  selected={selected}
                  onPress={() => setHomeCategory(cat.id)}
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

          <View style={{ marginTop: spacing.md }}>
            {isLoading ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: horizontalPadding,
                  gap: POPULAR_GAP,
                }}
              >
                <DestinationCardSkeleton width={POPULAR_CARD_WIDTH} />
                <DestinationCardSkeleton width={POPULAR_CARD_WIDTH} />
              </ScrollView>
            ) : categoryFilteredPopular.length === 0 ? (
              <EmptyState
                variant="search"
                title="No destinations here"
                description="Switch to All to browse every destination."
                actionLabel="Show All"
                onAction={() => setHomeCategory('All')}
              />
            ) : (
              <FlatList
                data={categoryFilteredPopular}
                horizontal
                showsHorizontalScrollIndicator={false}
                renderItem={renderPopularItem}
                keyExtractor={popularKeyExtractor}
                getItemLayout={popularGetItemLayout}
                ItemSeparatorComponent={popularSeparator}
                initialNumToRender={3}
                maxToRenderPerBatch={3}
                windowSize={3}
                removeClippedSubviews={Platform.OS === 'android'}
                contentContainerStyle={{ paddingHorizontal: horizontalPadding }}
              />
            )}
          </View>
        </View>

        {/* Featured Spotlight */}
        {featuredDest ? (
          <View style={{ paddingHorizontal: horizontalPadding, marginTop: spacing.xl }}>
            <AppText variant="h2" style={{ marginBottom: spacing.sm }}>
              Featured
            </AppText>
            <FeaturedSpotlightCard
              destination={featuredDest}
              saved={savedSet.has(featuredDest.id)}
              onPress={openDestination}
              onToggleSave={handleToggleFavorite}
            />
          </View>
        ) : null}

        {/* Recently Viewed */}
        {recentlyViewedList.length > 0 ? (
          <View style={{ marginTop: spacing.xl }}>
            <AppText
              variant="h2"
              style={{ paddingHorizontal: horizontalPadding, marginBottom: spacing.sm }}
            >
              Recently Viewed
            </AppText>
            <RecentlyViewedRow
              items={recentlyViewedList}
              horizontalPadding={horizontalPadding}
              onSelect={openDestination}
            />
          </View>
        ) : null}

        {/* Collections */}
        <View style={{ marginTop: spacing.xl }}>
          <AppText
            variant="h2"
            style={{ paddingHorizontal: horizontalPadding, marginBottom: spacing.sm }}
          >
            Collections
          </AppText>
          <CollectionBentoRow
            collections={EDITORIAL_COLLECTIONS}
            horizontalPadding={horizontalPadding}
            onSelectCollection={jumpToExploreWithCategory}
          />
        </View>

        {/* Recommended */}
        <View style={{ paddingHorizontal: horizontalPadding, marginTop: spacing.xl }}>
          <AppText variant="h2" style={{ marginBottom: spacing.sm }}>
            Recommended
          </AppText>
          {isLoading ? (
            <View style={{ gap: spacing.sm }}>
              <ListRowSkeleton />
              <ListRowSkeleton />
            </View>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {recommendedList.map((dest) => (
                <RecommendedRowCard
                  key={dest.id}
                  destination={dest}
                  saved={savedSet.has(dest.id)}
                  onPress={openDestination}
                  onToggleSave={handleToggleFavorite}
                />
              ))}
            </View>
          )}
        </View>

        {/* Single Concierge Planner Banner */}
        <View style={{ paddingHorizontal: horizontalPadding, marginTop: spacing.xl }}>
          <ConciergePromoBanner onOpenPlanner={handleOpenPlanner} />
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
  profileGreet: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 12,
  },
  greetingMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bellWrap: {
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedSearchCard: {
    borderWidth: 1.5,
  },
  expandedTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  closeExpandBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  instantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  instantThumb: {
    width: 42,
    height: 42,
  },
  exploreRedirect: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seeAllBtn: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
  },
});
