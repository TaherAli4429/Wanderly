import { create } from 'zustand';

import { travelCatalogApi } from '@/services/api/travelCatalogApi';
import { Review } from '@/types';

import { useAuthStore } from './useAuthStore';
import { useDestinationStore } from './useDestinationStore';

interface SubmitReviewInput {
  destinationId: string;
  rating: number;
  title: string;
  comment: string;
  travelSeason?: string;
}

const REVIEWS_FRESH_MS = 30_000;
let inFlightReviewsPromise: Promise<void> | null = null;

interface ReviewState {
  reviews: Review[];
  isLoading: boolean;
  errorMessage: string | null;
  lastFetchedAt: number;
  hydrate: () => Promise<void>;
  loadReviews: (destinationId?: string, forceRefresh?: boolean) => Promise<void>;
  loadReviewsForDestination: (destinationId: string) => Promise<void>;
  getReviewsForDestination: (destinationId: string) => Review[];
  submitReview: (input: SubmitReviewInput) => Promise<Review>;
  deleteReview: (reviewId: string, destinationId: string) => Promise<void>;
  reset: () => void;
}

export const useReviewStore = create<ReviewState>((set, get) => ({
  reviews: [],
  isLoading: false,
  errorMessage: null,
  lastFetchedAt: 0,

  hydrate: async () => {
    void get().loadReviews(undefined, false);
  },

  loadReviews: async (destinationId, forceRefresh = false) => {
    const state = get();
    if (!destinationId) {
      const isFresh =
        state.reviews.length > 0 && Date.now() - state.lastFetchedAt < REVIEWS_FRESH_MS;
      if (!forceRefresh && isFresh) return;
      if (inFlightReviewsPromise) return inFlightReviewsPromise;
    }

    set({ isLoading: state.reviews.length === 0, errorMessage: null });
    const run = (async () => {
      try {
        const res = await travelCatalogApi.fetchReviews(destinationId);
        set((prev) => {
          if (!destinationId) {
            return {
              reviews: res.data,
              isLoading: false,
              errorMessage: null,
              lastFetchedAt: Date.now(),
            };
          }
          const others = prev.reviews.filter((r) => r.destinationId !== destinationId);
          return {
            reviews: [...res.data, ...others],
            isLoading: false,
            errorMessage: null,
          };
        });
      } catch (error) {
        set({
          isLoading: false,
          errorMessage:
            error instanceof Error ? error.message : 'Unable to load traveler reviews.',
        });
      } finally {
        if (!destinationId) inFlightReviewsPromise = null;
      }
    })();

    if (!destinationId) inFlightReviewsPromise = run;
    return run;
  },

  loadReviewsForDestination: async (destinationId) => {
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await travelCatalogApi.fetchReviewsByDestination(destinationId);
      set((state) => {
        const others = state.reviews.filter((r) => r.destinationId !== destinationId);
        return {
          reviews: [...res.data, ...others],
          isLoading: false,
          errorMessage: null,
        };
      });
    } catch (error) {
      set({
        isLoading: false,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to load destination reviews.',
      });
    }
  },

  getReviewsForDestination: (destinationId) =>
    get()
      .reviews.filter((r) => r.destinationId === destinationId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

  submitReview: async ({ destinationId, rating, title, comment, travelSeason }) => {
    if (!useAuthStore.getState().isAuthenticated) {
      throw new Error('Please log in to publish a review.');
    }

    const res = await travelCatalogApi.createReview({
      destinationId,
      rating,
      title: title.trim(),
      comment: comment.trim(),
      travelSeason,
    });
    const created = res.data;

    set((state) => ({
      reviews: [created, ...state.reviews.filter((r) => r.id !== created.id)],
      errorMessage: null,
    }));

    void useDestinationStore.getState().refreshDestination(destinationId);
    void useAuthStore.getState().refreshCurrentUser();
    return created;
  },

  deleteReview: async (reviewId, destinationId) => {
    if (!useAuthStore.getState().isAuthenticated) {
      throw new Error('Please log in to delete your review.');
    }

    await travelCatalogApi.deleteReview(reviewId);
    set((state) => ({
      reviews: state.reviews.filter((r) => r.id !== reviewId),
      errorMessage: null,
    }));

    void useDestinationStore.getState().refreshDestination(destinationId);
    void useAuthStore.getState().refreshCurrentUser();
  },

  reset: () => set({ reviews: [], isLoading: false, errorMessage: null }),
}));
