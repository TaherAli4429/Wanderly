import { router } from 'expo-router';
import {
  ArrowUpDown,
  LayoutGrid,
  List,
  SlidersHorizontal,
} from 'lucide-react-native';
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
import { AppText } from '@/components/common/AppText';
import { DestinationCardSkeleton, ListRowSkeleton } from '@/components/common/Skeleton';
import { ToastBanner } from '@/components/common/ToastBanner';
import { SearchPill } from '@/components/inputs/SearchPill';
import { CATEGORIES, SORT_OPTIONS } from '@/constants/app';
import { ExploreFilterSheet } from '@/features/explore/ExploreFilterSheet';
import { ExploreResultCard } from '@/features/explore/ExploreResultCard';
import { SearchSuggestionsPanel } from '@/features/explore/SearchSuggestionsPanel';
import { CategoryIcon } from '@/features/home/CategoryIcon';
import { useAppTheme } from '@/hooks/useAppTheme';
import {
  filterAndSortDestinations,
  useDestinationStore,
} from '@/store/useDestinationStore';
import { useWishlistStore } from '@/store/useWishlistStore';
import { Destination } from '@/types';
import { useResponsive } from '@/utils/responsive';

export default function ExploreScreen() {
  const { colors, radius, spacing, icons } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding, width, gridColumns } = useResponsive();

  const destinations = useDestinationStore((s) => s.destinations);
  const filters = useDestinationStore((s) => s.filters);
  const recentSearches = useDestinationStore((s) => s.recentSearches);
  const isLoading = useDestinationStore((s) => s.isLoading);
  const errorMessage = useDestinationStore((s) => s.errorMessage);
  const loadDestinations = useDestinationStore((s) => s.loadDestinations);
  const setQuery = useDestinationStore((s) => s.setQuery);
  const setCategory = useDestinationStore((s) => s.setCategory);
  const setSortBy = useDestinationStore((s) => s.setSortBy);
  const applyFilters = useDestinationStore((s) => s.applyFilters);
  const resetFilters = useDestinationStore((s) => s.resetFilters);
  const addRecentSearch = useDestinationStore((s) => s.addRecentSearch);
  const clearRecentSearches = useDestinationStore((s) => s.clearRecentSearches);
  const setErrorForTest = useDestinationStore((s) => s.setErrorForTest);

  const savedIds = useWishlistStore((s) => s.savedIds);
  const toggleFavorite = useWishlistStore((s) => s.toggleFavorite);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const filteredResults = useMemo(
    () => filterAndSortDestinations(destinations, filters),
    [destinations, filters]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.category !== 'All') count += 1;
    if (filters.minRating > 0) count += 1;
    if (filters.priceRange !== 'all') count += 1;
    if (filters.maxPrice !== null) count += 1;
    if (filters.region !== 'All Regions') count += 1;
    return count;
  }, [filters]);

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.id === filters.sortBy)?.label ?? 'Most Popular';

  const cycleSort = useCallback(() => {
    const idx = SORT_OPTIONS.findIndex((opt) => opt.id === filters.sortBy);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
    setSortBy(next.id);
  }, [filters.sortBy, setSortBy]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDestinations(true);
    setRefreshing(false);
  }, [loadDestinations]);

  const handleOpenDestination = useCallback(
    (id: string) => {
      const q = filters.query.trim();
      if (q.length > 0) {
        addRecentSearch(q);
      }
      router.push({ pathname: '/destination/[id]', params: { id } });
    },
    [addRecentSearch, filters.query]
  );

  const handleToggleFavorite = useCallback(
    (id: string) => {
      void toggleFavorite(id);
    },
    [toggleFavorite]
  );

  const gridGap = spacing.sm;
  const numColumns = viewMode === 'grid' ? gridColumns : 1;
  const gridCardWidth = Math.floor(
    (width - horizontalPadding * 2 - gridGap * (gridColumns - 1)) / gridColumns
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<Destination>) => (
      <ExploreResultCard
        destination={item}
        saved={savedSet.has(item.id)}
        viewMode={viewMode}
        width={viewMode === 'grid' ? gridCardWidth : undefined}
        onPress={handleOpenDestination}
        onToggleSave={handleToggleFavorite}
      />
    ),
    [gridCardWidth, handleOpenDestination, handleToggleFavorite, savedSet, viewMode]
  );

  const keyExtractor = useCallback((item: Destination) => item.id, []);

  const listHeader = useMemo(
    () => (
      <View style={{ paddingTop: spacing.md }}>
        {showSuggestions ? (
          <View style={{ marginBottom: spacing.md }}>
            <SearchSuggestionsPanel
              query={filters.query}
              recentSearches={recentSearches}
              suggestions={filteredResults}
              onSelectTerm={(term) => {
                setQuery(term);
                addRecentSearch(term);
                setShowSuggestions(false);
              }}
              onSelectDestination={(id) => {
                setShowSuggestions(false);
                handleOpenDestination(id);
              }}
              onClearRecents={clearRecentSearches}
            />
          </View>
        ) : null}

        <View style={[styles.toolbar, { marginBottom: spacing.md }]}>
          <View style={{ flex: 1 }}>
            <AppText variant="label">
              {filteredResults.length}{' '}
              {filteredResults.length === 1 ? 'place' : 'places'}
            </AppText>
            {activeFilterCount > 0 ? (
              <Pressable
                onPress={resetFilters}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel="Clear all active filters"
              >
                <AppText variant="caption" color="accent">
                  {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} • Clear
                </AppText>
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.toolbarActions, { gap: spacing.xs }]}>
            <Pressable
              onPress={cycleSort}
              accessibilityRole="button"
              accessibilityLabel={`Sort by ${currentSortLabel}. Tap to change sort order.`}
              style={[
                styles.toolPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.full,
                  paddingHorizontal: spacing.sm,
                },
              ]}
            >
              <ArrowUpDown size={14} color={colors.primary} strokeWidth={icons.strokeWidth} />
              <AppText variant="caption" color="primary" style={{ marginLeft: 5 }}>
                {currentSortLabel.replace('Price: ', '')}
              </AppText>
            </Pressable>

            <Pressable
              onPress={() => setFilterSheetVisible(true)}
              accessibilityRole="button"
              accessibilityLabel="Open filter sheet"
              style={[
                styles.iconToggle,
                {
                  backgroundColor: activeFilterCount > 0 ? colors.primarySoft : colors.surface,
                  borderColor: activeFilterCount > 0 ? colors.primary : colors.border,
                  borderRadius: radius.full,
                },
              ]}
            >
              <SlidersHorizontal
                size={icons.sizes.sm}
                color={activeFilterCount > 0 ? colors.primary : colors.textPrimary}
                strokeWidth={icons.strokeWidth}
              />
            </Pressable>

            <Pressable
              onPress={() => setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))}
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${viewMode === 'grid' ? 'list' : 'grid'} view`}
              style={[
                styles.iconToggle,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: radius.full,
                },
              ]}
            >
              {viewMode === 'grid' ? (
                <List size={icons.sizes.sm} color={colors.textPrimary} strokeWidth={icons.strokeWidth} />
              ) : (
                <LayoutGrid size={icons.sizes.sm} color={colors.textPrimary} strokeWidth={icons.strokeWidth} />
              )}
            </Pressable>
          </View>
        </View>

        {errorMessage ? (
          <View style={{ marginBottom: spacing.sm }}>
            <ToastBanner
              visible
              type="error"
              durationMs={4500}
              message={errorMessage}
              onDismiss={() => setErrorForTest(null)}
            />
          </View>
        ) : null}
      </View>
    ),
    [
      activeFilterCount,
      addRecentSearch,
      clearRecentSearches,
      colors.border,
      colors.primary,
      colors.primarySoft,
      colors.surface,
      colors.textPrimary,
      currentSortLabel,
      cycleSort,
      errorMessage,
      filteredResults,
      filters.query,
      handleOpenDestination,
      icons.sizes.sm,
      icons.strokeWidth,
      radius.full,
      recentSearches,
      resetFilters,
      setErrorForTest,
      setQuery,
      showSuggestions,
      spacing.md,
      spacing.sm,
      spacing.xs,
      viewMode,
    ]
  );

  const listEmpty = useMemo(
    () =>
      isLoading ? (
        viewMode === 'grid' ? (
          <View style={[styles.skeletonGrid, { gap: gridGap }]}>
            <DestinationCardSkeleton width={gridCardWidth} />
            <DestinationCardSkeleton width={gridCardWidth} />
            <DestinationCardSkeleton width={gridCardWidth} />
            <DestinationCardSkeleton width={gridCardWidth} />
          </View>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <ListRowSkeleton />
            <ListRowSkeleton />
            <ListRowSkeleton />
          </View>
        )
      ) : (
        <EmptyState
          variant="search"
          title="No matching destinations"
          description="Try adjusting your filters or search term."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ),
    [gridCardWidth, gridGap, isLoading, resetFilters, spacing.sm, viewMode]
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.stickyHeader,
          {
            paddingTop: insets.top + spacing.sm,
            paddingHorizontal: horizontalPadding,
            paddingBottom: spacing.sm,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.titleRow}>
          <AppText variant="h1">Explore</AppText>
          <Pressable
            onPress={() => setShowSuggestions((prev) => !prev)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={showSuggestions ? 'Hide search ideas' : 'Show search ideas'}
            style={[
              styles.suggestionsToggle,
              {
                backgroundColor: showSuggestions ? colors.primarySoft : colors.surface,
                borderColor: colors.border,
                borderRadius: radius.full,
                paddingHorizontal: spacing.sm,
              },
            ]}
          >
            <AppText variant="caption" color={showSuggestions ? 'brand' : 'secondary'}>
              {showSuggestions ? 'Hide Ideas' : 'Ideas'}
            </AppText>
          </Pressable>
        </View>

        <View style={{ marginTop: spacing.sm }}>
          <SearchPill
            value={filters.query}
            expanded={showSuggestions}
            onFocusChange={(isFocused) => {
              if (isFocused) setShowSuggestions(true);
            }}
            onChangeText={(text) => {
              setQuery(text);
              if (text.trim().length > 0) setShowSuggestions(true);
            }}
            onSubmitEditing={() => {
              if (filters.query.trim()) addRecentSearch(filters.query.trim());
              setShowSuggestions(false);
            }}
            onPressFilter={() => setFilterSheetVisible(true)}
            hasActiveFilters={activeFilterCount > 0}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.xs, paddingTop: spacing.sm }}
        >
          {CATEGORIES.map((cat) => {
            const selected = filters.category === cat.id;
            return (
              <Chip
                key={cat.id}
                label={cat.label}
                selected={selected}
                onPress={() => setCategory(cat.id)}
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
      </View>

      <FlatList
        key={`${viewMode}_${numColumns}`}
        data={isLoading ? [] : filteredResults}
        numColumns={numColumns}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        columnWrapperStyle={numColumns > 1 ? { gap: gridGap, marginBottom: gridGap } : undefined}
        ItemSeparatorComponent={numColumns === 1 ? () => <View style={{ height: spacing.sm }} /> : undefined}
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
          paddingBottom: spacing.xxl,
          flexGrow: 1,
        }}
      />

      <ExploreFilterSheet
        visible={filterSheetVisible}
        initialFilters={filters}
        onClose={() => setFilterSheetVisible(false)}
        onApply={applyFilters}
        onResetAll={resetFilters}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stickyHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suggestionsToggle: {
    minHeight: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toolPill: {
    minHeight: 40,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconToggle: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
