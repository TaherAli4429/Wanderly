import { registerAuthSessionHooks, useAuthStore } from './useAuthStore';
import { useBookingStore } from './useBookingStore';
import { useDestinationStore } from './useDestinationStore';
import { useNotificationStore } from './useNotificationStore';
import { usePreferencesStore } from './usePreferencesStore';
import { useReviewStore } from './useReviewStore';
import { useTripStore } from './useTripStore';
import { useWishlistStore } from './useWishlistStore';

export function clearUserScopedStores(): void {
  useWishlistStore.getState().reset();
  useTripStore.getState().reset();
  useBookingStore.getState().reset();
  useNotificationStore.getState().reset();
}

export async function syncAuthenticatedStores(): Promise<void> {
  await Promise.all([
    useWishlistStore.getState().loadFavorites(),
    useTripStore.getState().loadTrips(),
    useBookingStore.getState().loadBookings(),
    useNotificationStore.getState().loadNotifications(),
    useDestinationStore.getState().loadDestinations(false),
    useReviewStore.getState().loadReviews(undefined, false),
  ]);
}

let hooksRegistered = false;

export function ensureAuthSessionHooks(): void {
  if (hooksRegistered) return;
  hooksRegistered = true;
  registerAuthSessionHooks({
    onAuthenticated: () => {
      void syncAuthenticatedStores();
    },
    onCleared: () => {
      clearUserScopedStores();
    },
  });
}

export async function hydrateAllStores(): Promise<void> {
  ensureAuthSessionHooks();

  await Promise.all([
    useAuthStore.getState().hydrate(),
    usePreferencesStore.getState().hydrate(),
  ]);

  // Public catalog + reviews load immediately; user-scoped data loads only when authenticated.
  const tasks: Promise<void>[] = [
    useDestinationStore.getState().hydrate(),
    useReviewStore.getState().hydrate(),
  ];

  if (useAuthStore.getState().isAuthenticated) {
    tasks.push(
      useWishlistStore.getState().hydrate(),
      useTripStore.getState().hydrate(),
      useBookingStore.getState().hydrate(),
      useNotificationStore.getState().hydrate()
    );
  } else {
    clearUserScopedStores();
  }

  await Promise.all(tasks);
}
