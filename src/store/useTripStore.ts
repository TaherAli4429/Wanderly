import { create } from 'zustand';

import {
  travelCatalogApi,
  UpdateTripPayload,
} from '@/services/api/travelCatalogApi';
import { Destination, ItineraryActivity, Trip } from '@/types';

import { useAuthStore } from './useAuthStore';
import { useNotificationStore } from './useNotificationStore';

interface CreateTripInput {
  destination: Destination;
  title: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budgetTotal: number;
  status?: 'upcoming' | 'past';
}

interface TripState {
  trips: Trip[];
  isLoading: boolean;
  errorMessage: string | null;
  hydrate: () => Promise<void>;
  loadTrips: () => Promise<void>;
  refresh: () => Promise<void>;
  createTrip: (input: CreateTripInput) => Promise<Trip>;
  updateTrip: (tripId: string, payload: UpdateTripPayload) => Promise<Trip>;
  deleteTrip: (tripId: string) => Promise<void>;
  addActivity: (tripId: string, activity: Omit<ItineraryActivity, 'id'>) => Promise<void>;
  updateActivity: (tripId: string, activity: ItineraryActivity) => Promise<void>;
  deleteActivity: (tripId: string, activityId: string) => Promise<void>;
  reset: () => void;
}

function sortItinerary(items: ItineraryActivity[]): ItineraryActivity[] {
  return [...items].sort((a, b) =>
    a.day !== b.day ? a.day - b.day : a.time.localeCompare(b.time)
  );
}

export const useTripStore = create<TripState>((set, get) => ({
  trips: [],
  isLoading: false,
  errorMessage: null,

  hydrate: async () => {
    if (useAuthStore.getState().isAuthenticated) {
      await get().loadTrips();
    } else {
      set({ trips: [], errorMessage: null });
    }
  },

  loadTrips: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ trips: [], isLoading: false, errorMessage: null });
      return;
    }
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await travelCatalogApi.fetchTrips();
      set({ trips: res.data, isLoading: false, errorMessage: null });
    } catch (error) {
      set({
        isLoading: false,
        errorMessage: error instanceof Error ? error.message : 'Unable to load trips.',
      });
    }
  },

  refresh: async () => {
    await get().loadTrips();
  },

  createTrip: async ({
    destination,
    title,
    startDate,
    endDate,
    travelers,
    budgetTotal,
    status,
  }) => {
    if (!useAuthStore.getState().isAuthenticated) {
      throw new Error('Please log in to create a trip.');
    }

    const res = await travelCatalogApi.createTrip({
      destinationId: destination.id,
      title: title.trim() || `${destination.name} Getaway`,
      startDate,
      endDate,
      travelers,
      budgetTotal: Math.round(budgetTotal),
      status,
    });
    const created = res.data;

    set((state) => ({
      trips: [created, ...state.trips.filter((t) => t.id !== created.id)],
      errorMessage: null,
    }));

    void useAuthStore.getState().refreshCurrentUser();
    void useNotificationStore.getState().loadNotifications();
    return created;
  },

  updateTrip: async (tripId, payload) => {
    const res = await travelCatalogApi.updateTrip(tripId, payload);
    const updated = res.data;
    set((state) => ({
      trips: state.trips.map((t) => (t.id === tripId ? updated : t)),
      errorMessage: null,
    }));
    return updated;
  },

  deleteTrip: async (tripId) => {
    const previous = get().trips;
    set({
      trips: previous.filter((t) => t.id !== tripId),
      errorMessage: null,
    });
    try {
      await travelCatalogApi.deleteTrip(tripId);
      void useAuthStore.getState().refreshCurrentUser();
    } catch (error) {
      set({
        trips: previous,
        errorMessage: error instanceof Error ? error.message : 'Unable to delete trip.',
      });
      throw error;
    }
  },

  addActivity: async (tripId, activity) => {
    const res = await travelCatalogApi.addItineraryItem(tripId, activity);
    const created = res.data;
    set((state) => ({
      trips: state.trips.map((trip) =>
        trip.id === tripId
          ? { ...trip, itinerary: sortItinerary([...trip.itinerary, created]) }
          : trip
      ),
      errorMessage: null,
    }));
  },

  updateActivity: async (tripId, activity) => {
    const { id, ...payload } = activity;
    const res = await travelCatalogApi.updateItineraryItem(tripId, id, payload);
    const updated = res.data;
    set((state) => ({
      trips: state.trips.map((trip) =>
        trip.id === tripId
          ? {
              ...trip,
              itinerary: sortItinerary(
                trip.itinerary.map((item) => (item.id === id ? updated : item))
              ),
            }
          : trip
      ),
      errorMessage: null,
    }));
  },

  deleteActivity: async (tripId, activityId) => {
    const previous = get().trips;
    set({
      trips: previous.map((trip) =>
        trip.id === tripId
          ? {
              ...trip,
              itinerary: trip.itinerary.filter((item) => item.id !== activityId),
            }
          : trip
      ),
      errorMessage: null,
    });
    try {
      await travelCatalogApi.deleteItineraryItem(tripId, activityId);
    } catch (error) {
      set({
        trips: previous,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to delete activity.',
      });
      throw error;
    }
  },

  reset: () => set({ trips: [], isLoading: false, errorMessage: null }),
}));
