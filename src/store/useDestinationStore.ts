import { create } from 'zustand';

import { travelCatalogApi } from '@/services/api/travelCatalogApi';
import { preferencesStorage } from '@/services/storage/preferencesStorage';
import { PREFERENCE_STORAGE_KEYS } from '@/services/storage/storageKeys';
import {
  Destination,
  DestinationCategory,
  ExploreFilters,
  PriceRangeFilter,
  SortOption,
} from '@/types';

const DEFAULT_FILTERS: ExploreFilters = {
  query: '',
  category: 'All',
  minRating: 0,
  priceRange: 'all',
  maxPrice: null,
  region: 'All Regions',
  sortBy: 'popular',
};

const CATALOG_FRESH_MS = 30_000;
let inFlightDestinationsPromise: Promise<void> | null = null;

interface DestinationState {
  destinations: Destination[];
  recentlyViewedIds: string[];
  recentSearches: string[];
  filters: ExploreFilters;
  isLoading: boolean;
  errorMessage: string | null;
  lastFetchedAt: number;
  hydrate: () => Promise<void>;
  loadDestinations: (forceRefresh?: boolean) => Promise<void>;
  refreshDestination: (id: string) => Promise<Destination | null>;
  markRecentlyViewed: (id: string) => void;
  setQuery: (query: string) => void;
  setCategory: (category: DestinationCategory) => void;
  setMinRating: (rating: number) => void;
  setPriceRange: (priceRange: PriceRangeFilter) => void;
  setMaxPrice: (maxPrice: number | null) => void;
  setRegion: (region: string) => void;
  setSortBy: (sortBy: SortOption) => void;
  applyFilters: (partial: Partial<ExploreFilters>) => void;
  resetFilters: () => void;
  addRecentSearch: (term: string) => void;
  clearRecentSearches: () => void;
  applyReviewStats: (destinationId: string, newRating: number) => void;
  setErrorForTest: (message: string | null) => void;
}

export const useDestinationStore = create<DestinationState>((set, get) => ({
  destinations: [],
  recentlyViewedIds: [],
  recentSearches: [],
  filters: DEFAULT_FILTERS,
  isLoading: false,
  errorMessage: null,
  lastFetchedAt: 0,

  hydrate: async () => {
    const [recentViewed, recentSearches] = await Promise.all([
      preferencesStorage.getJson<string[]>(PREFERENCE_STORAGE_KEYS.recentlyViewedIds),
      preferencesStorage.getJson<string[]>(PREFERENCE_STORAGE_KEYS.recentSearches),
    ]);
    set({
      recentlyViewedIds: recentViewed ?? [],
      recentSearches: recentSearches ?? [],
    });
    void get().loadDestinations(false);
  },

  loadDestinations: async (forceRefresh = false) => {
    const state = get();
    const isFresh =
      state.destinations.length > 0 &&
      Date.now() - state.lastFetchedAt < CATALOG_FRESH_MS;
    if (!forceRefresh && isFresh) {
      return;
    }
    if (inFlightDestinationsPromise) {
      return inFlightDestinationsPromise;
    }

    set({ isLoading: state.destinations.length === 0, errorMessage: null });
    inFlightDestinationsPromise = (async () => {
      try {
        const res = await travelCatalogApi.fetchDestinations({ pageSize: 100 });
        set({
          destinations: res.data,
          isLoading: false,
          errorMessage: null,
          lastFetchedAt: Date.now(),
        });
      } catch (error) {
        set({
          isLoading: false,
          errorMessage:
            error instanceof Error
              ? error.message
              : 'Unable to load destinations from the server.',
        });
      } finally {
        inFlightDestinationsPromise = null;
      }
    })();

    return inFlightDestinationsPromise;
  },

  refreshDestination: async (id) => {
    try {
      const res = await travelCatalogApi.fetchDestinationById(id);
      const updated = res.data;
      set((state) => {
        const exists = state.destinations.some((d) => d.id === updated.id);
        return {
          destinations: exists
            ? state.destinations.map((d) => (d.id === updated.id ? updated : d))
            : [...state.destinations, updated],
        };
      });
      return updated;
    } catch {
      return null;
    }
  },

  markRecentlyViewed: (id) => {
    const next = [id, ...get().recentlyViewedIds.filter((item) => item !== id)].slice(0, 6);
    set({ recentlyViewedIds: next });
    void preferencesStorage.setJson(PREFERENCE_STORAGE_KEYS.recentlyViewedIds, next);
  },

  setQuery: (query) => set((state) => ({ filters: { ...state.filters, query } })),
  setCategory: (category) => set((state) => ({ filters: { ...state.filters, category } })),
  setMinRating: (minRating) => set((state) => ({ filters: { ...state.filters, minRating } })),
  setPriceRange: (priceRange) => set((state) => ({ filters: { ...state.filters, priceRange } })),
  setMaxPrice: (maxPrice) => set((state) => ({ filters: { ...state.filters, maxPrice } })),
  setRegion: (region) => set((state) => ({ filters: { ...state.filters, region } })),
  setSortBy: (sortBy) => set((state) => ({ filters: { ...state.filters, sortBy } })),

  applyFilters: (partial) =>
    set((state) => ({ filters: { ...state.filters, ...partial } })),

  resetFilters: () => set({ filters: DEFAULT_FILTERS }),

  addRecentSearch: (term) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    const next = [
      cleaned,
      ...get().recentSearches.filter((s) => s.toLowerCase() !== cleaned.toLowerCase()),
    ].slice(0, 6);
    set({ recentSearches: next });
    void preferencesStorage.setJson(PREFERENCE_STORAGE_KEYS.recentSearches, next);
  },

  clearRecentSearches: () => {
    set({ recentSearches: [] });
    void preferencesStorage.setJson(PREFERENCE_STORAGE_KEYS.recentSearches, []);
  },

  applyReviewStats: (destinationId, newReviewRating) => {
    set((state) => ({
      destinations: state.destinations.map((dest) => {
        if (dest.id !== destinationId) return dest;
        const totalReviews = dest.reviewsCount + 1;
        const updatedAvg = Number(
          ((dest.rating * dest.reviewsCount + newReviewRating) / totalReviews).toFixed(2)
        );
        return {
          ...dest,
          rating: updatedAvg,
          reviewsCount: totalReviews,
        };
      }),
    }));
  },

  setErrorForTest: (message) => set({ errorMessage: message }),
}));

export function filterAndSortDestinations(
  destinations: Destination[],
  filters: ExploreFilters
): Destination[] {
  const query = filters.query.trim().toLowerCase();

  const filtered = destinations.filter((dest) => {
    if (filters.category !== 'All' && dest.category !== filters.category) {
      return false;
    }
    if (filters.region !== 'All Regions' && dest.region !== filters.region) {
      return false;
    }
    if (dest.rating < filters.minRating) {
      return false;
    }
    if (filters.priceRange === 'under_550' && dest.pricePerPerson >= 550) {
      return false;
    }
    if (
      filters.priceRange === '550_to_750' &&
      (dest.pricePerPerson < 550 || dest.pricePerPerson > 750)
    ) {
      return false;
    }
    if (filters.priceRange === 'over_750' && dest.pricePerPerson <= 750) {
      return false;
    }
    if (filters.maxPrice !== null && dest.pricePerPerson > filters.maxPrice) {
      return false;
    }
    if (query.length > 0) {
      const searchable = `${dest.name} ${dest.country} ${dest.region} ${dest.category} ${dest.tagline} ${(dest.tags ?? []).join(' ')}`.toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'rating':
        return b.rating - a.rating;
      case 'price_asc':
        return a.pricePerPerson - b.pricePerPerson;
      case 'price_desc':
        return b.pricePerPerson - a.pricePerPerson;
      case 'popular':
      default:
        return b.popularityScore - a.popularityScore;
    }
  });
}
