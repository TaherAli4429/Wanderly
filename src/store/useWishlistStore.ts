import { create } from 'zustand';

import { travelCatalogApi } from '@/services/api/travelCatalogApi';

import { useAuthStore } from './useAuthStore';

interface WishlistState {
  savedIds: string[];
  isLoading: boolean;
  errorMessage: string | null;
  hydrate: () => Promise<void>;
  loadFavorites: () => Promise<void>;
  refresh: () => Promise<void>;
  isSaved: (id: string) => boolean;
  toggleFavorite: (id: string) => Promise<void>;
  removeFavorite: (id: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  reset: () => void;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  savedIds: [],
  isLoading: false,
  errorMessage: null,

  hydrate: async () => {
    if (useAuthStore.getState().isAuthenticated) {
      await get().loadFavorites();
    } else {
      set({ savedIds: [], errorMessage: null });
    }
  },

  loadFavorites: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ savedIds: [], isLoading: false, errorMessage: null });
      return;
    }
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await travelCatalogApi.fetchFavorites();
      set({
        savedIds: res.data.map((item) => item.destinationId),
        isLoading: false,
        errorMessage: null,
      });
    } catch (error) {
      set({
        isLoading: false,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to load saved destinations.',
      });
    }
  },

  refresh: async () => {
    await get().loadFavorites();
  },

  isSaved: (id) => get().savedIds.includes(id),

  toggleFavorite: async (id) => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ errorMessage: 'Please log in to save destinations.' });
      return;
    }
    const previous = get().savedIds;
    const exists = previous.includes(id);
    const next = exists ? previous.filter((item) => item !== id) : [id, ...previous];
    set({ savedIds: next, errorMessage: null });

    try {
      await travelCatalogApi.toggleFavoriteRemote(id, !exists);
      void useAuthStore.getState().refreshCurrentUser();
    } catch (error) {
      set({
        savedIds: previous,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to update saved destination.',
      });
    }
  },

  removeFavorite: async (id) => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ errorMessage: 'Please log in to manage saved destinations.' });
      return;
    }
    const previous = get().savedIds;
    set({
      savedIds: previous.filter((item) => item !== id),
      errorMessage: null,
    });
    try {
      await travelCatalogApi.removeFavorite(id);
      void useAuthStore.getState().refreshCurrentUser();
    } catch (error) {
      set({
        savedIds: previous,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to remove saved destination.',
      });
    }
  },

  clearWishlist: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ savedIds: [] });
      return;
    }
    const previous = get().savedIds;
    set({ savedIds: [], errorMessage: null });
    try {
      await Promise.all(previous.map((id) => travelCatalogApi.removeFavorite(id)));
      void useAuthStore.getState().refreshCurrentUser();
    } catch (error) {
      set({
        errorMessage:
          error instanceof Error ? error.message : 'Unable to clear all saved destinations.',
      });
      await get().loadFavorites();
    }
  },

  reset: () => set({ savedIds: [], isLoading: false, errorMessage: null }),
}));
