import { create } from 'zustand';

import { travelCatalogApi } from '@/services/api/travelCatalogApi';
import { AppNotification } from '@/types';

import { useAuthStore } from './useAuthStore';

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  errorMessage: string | null;
  hydrate: () => Promise<void>;
  loadNotifications: () => Promise<void>;
  refresh: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  reset: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  errorMessage: null,

  hydrate: async () => {
    if (useAuthStore.getState().isAuthenticated) {
      await get().loadNotifications();
    } else {
      set({ notifications: [], unreadCount: 0, errorMessage: null });
    }
  },

  loadNotifications: async () => {
    if (!useAuthStore.getState().isAuthenticated) {
      set({ notifications: [], unreadCount: 0, isLoading: false, errorMessage: null });
      return;
    }
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await travelCatalogApi.fetchNotifications();
      const items = res.data;
      set({
        notifications: items,
        unreadCount: items.filter((n) => !n.isRead).length,
        isLoading: false,
        errorMessage: null,
      });
    } catch (error) {
      set({
        isLoading: false,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to load notifications.',
      });
    }
  },

  refresh: async () => {
    await get().loadNotifications();
  },

  markAsRead: async (id) => {
    const previous = get().notifications;
    const next = previous.map((n) => (n.id === id ? { ...n, isRead: true } : n));
    set({
      notifications: next,
      unreadCount: next.filter((n) => !n.isRead).length,
      errorMessage: null,
    });
    try {
      const res = await travelCatalogApi.markNotificationRead(id);
      set((state) => {
        const synced = state.notifications.map((n) => (n.id === id ? res.data : n));
        return {
          notifications: synced,
          unreadCount: synced.filter((n) => !n.isRead).length,
        };
      });
    } catch (error) {
      set({
        notifications: previous,
        unreadCount: previous.filter((n) => !n.isRead).length,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to mark notification as read.',
      });
    }
  },

  markAllAsRead: async () => {
    const previous = get().notifications;
    const next = previous.map((n) => ({ ...n, isRead: true }));
    set({ notifications: next, unreadCount: 0, errorMessage: null });
    try {
      await travelCatalogApi.markAllNotificationsRead();
    } catch (error) {
      set({
        notifications: previous,
        unreadCount: previous.filter((n) => !n.isRead).length,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to mark notifications as read.',
      });
    }
  },

  deleteNotification: async (id) => {
    const previous = get().notifications;
    const next = previous.filter((n) => n.id !== id);
    set({
      notifications: next,
      unreadCount: next.filter((n) => !n.isRead).length,
      errorMessage: null,
    });
    try {
      await travelCatalogApi.deleteNotification(id);
    } catch (error) {
      set({
        notifications: previous,
        unreadCount: previous.filter((n) => !n.isRead).length,
        errorMessage:
          error instanceof Error ? error.message : 'Unable to delete notification.',
      });
    }
  },

  clearAll: async () => {
    const previous = get().notifications;
    set({ notifications: [], unreadCount: 0, errorMessage: null });
    try {
      await Promise.all(previous.map((n) => travelCatalogApi.deleteNotification(n.id)));
    } catch (error) {
      set({
        errorMessage:
          error instanceof Error ? error.message : 'Unable to clear notifications.',
      });
      await get().loadNotifications();
    }
  },

  reset: () => set({ notifications: [], unreadCount: 0, isLoading: false, errorMessage: null }),
}));
