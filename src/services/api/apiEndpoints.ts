import { APP_CONFIG } from '@/constants/app';

const baseUrl = APP_CONFIG.apiBaseUrl;

export const API_ENDPOINTS = {
  auth: {
    register: `${baseUrl}/auth/register`,
    login: `${baseUrl}/auth/login`,
    me: `${baseUrl}/auth/me`,
    refresh: `${baseUrl}/auth/refresh`,
    logout: `${baseUrl}/auth/logout`,
    forgotPassword: `${baseUrl}/auth/forgot-password`,
    resetPassword: `${baseUrl}/auth/reset-password`,
  },
  users: {
    profile: `${baseUrl}/users/me`,
    changePassword: `${baseUrl}/users/me/change-password`,
  },
  destinations: {
    list: `${baseUrl}/destinations`,
    featured: `${baseUrl}/destinations/featured`,
    categories: `${baseUrl}/destinations/categories`,
    detail: (id: string) => `${baseUrl}/destinations/${encodeURIComponent(id)}`,
  },
  favorites: {
    list: `${baseUrl}/favorites`,
    byDestination: (destinationId: string) =>
      `${baseUrl}/favorites/${encodeURIComponent(destinationId)}`,
    check: (destinationId: string) =>
      `${baseUrl}/favorites/check/${encodeURIComponent(destinationId)}`,
  },
  reviews: {
    list: `${baseUrl}/reviews`,
    byId: (id: string) => `${baseUrl}/reviews/${encodeURIComponent(id)}`,
    byDestination: (destinationId: string) =>
      `${baseUrl}/reviews/destination/${encodeURIComponent(destinationId)}`,
    myReviews: `${baseUrl}/reviews/my-reviews`,
  },
  notifications: {
    list: `${baseUrl}/notifications`,
    unreadCount: `${baseUrl}/notifications/unread-count`,
    byId: (id: string) => `${baseUrl}/notifications/${encodeURIComponent(id)}`,
    markRead: (id: string) =>
      `${baseUrl}/notifications/${encodeURIComponent(id)}/read`,
    markAllRead: `${baseUrl}/notifications/read-all`,
  },
  trips: {
    list: `${baseUrl}/trips`,
    detail: (id: string) => `${baseUrl}/trips/${encodeURIComponent(id)}`,
    itinerary: (tripId: string) =>
      `${baseUrl}/trips/${encodeURIComponent(tripId)}/itinerary`,
    itineraryItem: (tripId: string, itemId: string) =>
      `${baseUrl}/trips/${encodeURIComponent(tripId)}/itinerary/${encodeURIComponent(itemId)}`,
  },
  bookings: {
    list: `${baseUrl}/bookings`,
    detail: (id: string) => `${baseUrl}/bookings/${encodeURIComponent(id)}`,
    complete: (id: string) => `${baseUrl}/bookings/${encodeURIComponent(id)}/complete`,
    adminList: `${baseUrl}/bookings/admin/all`,
    adminStats: `${baseUrl}/bookings/admin/stats`,
    adminConfirmPayment: (id: string) =>
      `${baseUrl}/bookings/admin/${encodeURIComponent(id)}/confirm-payment`,
  },
} as const;
