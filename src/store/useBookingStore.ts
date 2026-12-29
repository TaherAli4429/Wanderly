import { create } from 'zustand';

import {
  CreateBookingPayload,
  travelCatalogApi,
} from '@/services/api/travelCatalogApi';
import { AdminBooking, AdminDashboardStats, Booking, PaymentStatus } from '@/types';

import { useAuthStore } from './useAuthStore';
import { useNotificationStore } from './useNotificationStore';
import { useTripStore } from './useTripStore';

interface BookingState {
  bookings: Booking[];
  adminBookings: AdminBooking[];
  adminStats: AdminDashboardStats | null;
  isLoading: boolean;
  isAdminLoading: boolean;
  isStatsLoading: boolean;
  errorMessage: string | null;
  hydrate: () => Promise<void>;
  loadBookings: () => Promise<void>;
  createBooking: (payload: CreateBookingPayload) => Promise<Booking>;
  completeBooking: (bookingId: string) => Promise<Booking>;
  loadAdminDashboardStats: () => Promise<void>;
  loadAdminBookings: (paymentStatus?: PaymentStatus) => Promise<void>;
  confirmCashPayment: (bookingId: string) => Promise<AdminBooking>;
  reset: () => void;
}

export const useBookingStore = create<BookingState>((set, get) => ({
  bookings: [],
  adminBookings: [],
  adminStats: null,
  isLoading: false,
  isAdminLoading: false,
  isStatsLoading: false,
  errorMessage: null,

  hydrate: async () => {
    if (useAuthStore.getState().isAuthenticated) {
      await get().loadBookings();
    } else {
      set({ bookings: [], adminBookings: [], errorMessage: null });
    }
  },

  loadBookings: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ bookings: [], isLoading: false, errorMessage: null });
      return;
    }
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await travelCatalogApi.fetchBookings();
      set({ bookings: res.data, isLoading: false, errorMessage: null });
    } catch (error) {
      set({
        isLoading: false,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to load bookings.',
      });
    }
  },

  createBooking: async (payload) => {
    if (!useAuthStore.getState().isAuthenticated) {
      throw new Error('Please log in to confirm your booking.');
    }
    const res = await travelCatalogApi.createBooking(payload);
    const created = res.data;
    set((state) => ({
      bookings: [created, ...state.bookings.filter((b) => b.id !== created.id)],
      errorMessage: null,
    }));
    void useTripStore.getState().loadTrips();
    void useNotificationStore.getState().loadNotifications();
    void useAuthStore.getState().refreshCurrentUser();
    return created;
  },

  completeBooking: async (bookingId) => {
    const res = await travelCatalogApi.completeBooking(bookingId);
    const updated = res.data;
    set((state) => ({
      bookings: state.bookings.map((b) => (b.id === bookingId ? updated : b)),
      errorMessage: null,
    }));
    void useTripStore.getState().loadTrips();
    void useNotificationStore.getState().loadNotifications();
    return updated;
  },

  loadAdminDashboardStats: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ adminStats: null, isStatsLoading: false });
      return;
    }
    set({ isStatsLoading: true, errorMessage: null });
    try {
      const res = await travelCatalogApi.fetchAdminDashboardStats();
      set({ adminStats: res.data, isStatsLoading: false, errorMessage: null });
    } catch (error) {
      set({
        isStatsLoading: false,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to load dashboard stats.',
      });
    }
  },

  loadAdminBookings: async (paymentStatus) => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ adminBookings: [], isAdminLoading: false, errorMessage: null });
      return;
    }
    set({ isAdminLoading: true, errorMessage: null });
    try {
      const res = await travelCatalogApi.fetchAdminBookings(paymentStatus);
      set({ adminBookings: res.data, isAdminLoading: false, errorMessage: null });
    } catch (error) {
      set({
        isAdminLoading: false,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to load bookings.',
      });
    }
  },

  confirmCashPayment: async (bookingId) => {
    const res = await travelCatalogApi.confirmCashPaymentAdmin(bookingId);
    const updated = res.data;
    set((state) => ({
      adminBookings: state.adminBookings.map((b) =>
        b.id === bookingId ? updated : b
      ),
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, ...updated } : b
      ),
      errorMessage: null,
    }));
    void useTripStore.getState().loadTrips();
    void useNotificationStore.getState().loadNotifications();
    void get().loadAdminDashboardStats();
    return updated;
  },

  reset: () =>
    set({
      bookings: [],
      adminBookings: [],
      adminStats: null,
      isLoading: false,
      isAdminLoading: false,
      isStatsLoading: false,
      errorMessage: null,
    }),
}));
