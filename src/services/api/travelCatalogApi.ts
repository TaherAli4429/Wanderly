import {
  AdminBooking,
  AdminDashboardStats,
  AppNotification,
  Booking,
  CategorySummary,
  Destination,
  FavoriteItem,
  FavoriteStatus,
  ItineraryActivity,
  PaymentStatus,
  Review,
  Trip,
} from '@/types';

import { ApiEnvelope, apiRequest } from './apiClient';
import { API_ENDPOINTS } from './apiEndpoints';

export interface DestinationQueryParams {
  search?: string;
  category?: string;
  region?: string;
  minRating?: number;
  minPrice?: number;
  maxPrice?: number;
  priceRange?: 'all' | 'under_550' | '550_to_750' | 'over_750';
  featured?: boolean;
  trending?: boolean;
  recommended?: boolean;
  sortBy?: 'popular' | 'rating' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export interface CreateReviewPayload {
  destinationId: string;
  rating: number;
  title: string;
  comment: string;
  travelSeason?: string;
}

export interface CreateTripPayload {
  destinationId: string;
  title: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budgetTotal: number;
  status?: 'upcoming' | 'past';
}

export interface UpdateTripPayload {
  title: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budgetTotal: number;
  status: 'upcoming' | 'past';
}

export type ItineraryActivityPayload = Omit<ItineraryActivity, 'id'>;

export interface CreateBookingPayload {
  destinationId: string;
  tripId?: string;
  title?: string;
  startDate: string;
  endDate: string;
  travelers: number;
  paymentMethod: 'cash_on_delivery';
  notes?: string;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== ''
  );
  if (entries.length === 0) return '';
  const query = entries
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  return `?${query}`;
}

/**
 * Live travel catalog, favorites, reviews, notifications, and trips API client
 * connected to the Wanderly 2.0 Python FastAPI backend (`wanderly_v2_db`).
 */
export const travelCatalogApi = {
  // --- Destinations (public) ---
  async fetchDestinations(
    params: DestinationQueryParams = { pageSize: 100 }
  ): Promise<ApiEnvelope<Destination[]>> {
    const query = buildQuery({
      search: params.search,
      category: params.category,
      region: params.region,
      minRating: params.minRating,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      priceRange: params.priceRange,
      featured: params.featured,
      trending: params.trending,
      recommended: params.recommended,
      sortBy: params.sortBy,
      page: params.page,
      pageSize: params.pageSize ?? 100,
    });
    return apiRequest<Destination[]>(`${API_ENDPOINTS.destinations.list}${query}`);
  },

  async fetchFeaturedDestinations(limit = 10): Promise<ApiEnvelope<Destination[]>> {
    return apiRequest<Destination[]>(
      `${API_ENDPOINTS.destinations.featured}${buildQuery({ limit })}`
    );
  },

  async fetchCategories(): Promise<ApiEnvelope<CategorySummary[]>> {
    return apiRequest<CategorySummary[]>(API_ENDPOINTS.destinations.categories);
  },

  async fetchDestinationById(id: string): Promise<ApiEnvelope<Destination>> {
    return apiRequest<Destination>(API_ENDPOINTS.destinations.detail(id));
  },

  // --- Favorites (authenticated) ---
  async fetchFavorites(): Promise<ApiEnvelope<FavoriteItem[]>> {
    return apiRequest<FavoriteItem[]>(API_ENDPOINTS.favorites.list, {
      requiresAuth: true,
    });
  },

  async addFavorite(destinationId: string): Promise<ApiEnvelope<FavoriteStatus>> {
    return apiRequest<FavoriteStatus>(API_ENDPOINTS.favorites.byDestination(destinationId), {
      method: 'POST',
      requiresAuth: true,
    });
  },

  async removeFavorite(destinationId: string): Promise<ApiEnvelope<FavoriteStatus>> {
    return apiRequest<FavoriteStatus>(API_ENDPOINTS.favorites.byDestination(destinationId), {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async checkFavorite(destinationId: string): Promise<ApiEnvelope<FavoriteStatus>> {
    return apiRequest<FavoriteStatus>(API_ENDPOINTS.favorites.check(destinationId), {
      requiresAuth: true,
    });
  },

  async toggleFavoriteRemote(
    destinationId: string,
    saved: boolean
  ): Promise<ApiEnvelope<FavoriteStatus>> {
    return saved ? this.addFavorite(destinationId) : this.removeFavorite(destinationId);
  },

  // --- Reviews ---
  async fetchReviews(destinationId?: string): Promise<ApiEnvelope<Review[]>> {
    const query = buildQuery({ destinationId, pageSize: 100 });
    return apiRequest<Review[]>(`${API_ENDPOINTS.reviews.list}${query}`);
  },

  async fetchReviewsByDestination(destinationId: string): Promise<ApiEnvelope<Review[]>> {
    return apiRequest<Review[]>(API_ENDPOINTS.reviews.byDestination(destinationId));
  },

  async fetchMyReviews(): Promise<ApiEnvelope<Review[]>> {
    return apiRequest<Review[]>(API_ENDPOINTS.reviews.myReviews, {
      requiresAuth: true,
    });
  },

  async createReview(payload: CreateReviewPayload): Promise<ApiEnvelope<Review>> {
    return apiRequest<Review>(API_ENDPOINTS.reviews.list, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  async deleteReview(reviewId: string): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.reviews.byId(reviewId), {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  // --- Notifications (authenticated) ---
  async fetchNotifications(unreadOnly = false): Promise<ApiEnvelope<AppNotification[]>> {
    const query = unreadOnly ? '?unreadOnly=true' : '';
    return apiRequest<AppNotification[]>(`${API_ENDPOINTS.notifications.list}${query}`, {
      requiresAuth: true,
    });
  },

  async fetchUnreadCount(): Promise<ApiEnvelope<{ unreadCount: number }>> {
    return apiRequest<{ unreadCount: number }>(API_ENDPOINTS.notifications.unreadCount, {
      requiresAuth: true,
    });
  },

  async markNotificationRead(id: string): Promise<ApiEnvelope<AppNotification>> {
    return apiRequest<AppNotification>(API_ENDPOINTS.notifications.markRead(id), {
      method: 'PATCH',
      requiresAuth: true,
    });
  },

  async markAllNotificationsRead(): Promise<ApiEnvelope<{ updatedCount: number }>> {
    return apiRequest<{ updatedCount: number }>(API_ENDPOINTS.notifications.markAllRead, {
      method: 'PATCH',
      requiresAuth: true,
    });
  },

  async deleteNotification(id: string): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.notifications.byId(id), {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  // --- Trips & Itinerary (authenticated) ---
  async fetchTrips(status?: 'upcoming' | 'past'): Promise<ApiEnvelope<Trip[]>> {
    const query = buildQuery({ status });
    return apiRequest<Trip[]>(`${API_ENDPOINTS.trips.list}${query}`, {
      requiresAuth: true,
    });
  },

  async fetchTripById(id: string): Promise<ApiEnvelope<Trip>> {
    return apiRequest<Trip>(API_ENDPOINTS.trips.detail(id), {
      requiresAuth: true,
    });
  },

  async createTrip(payload: CreateTripPayload): Promise<ApiEnvelope<Trip>> {
    return apiRequest<Trip>(API_ENDPOINTS.trips.list, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  async updateTrip(id: string, payload: UpdateTripPayload): Promise<ApiEnvelope<Trip>> {
    return apiRequest<Trip>(API_ENDPOINTS.trips.detail(id), {
      method: 'PUT',
      requiresAuth: true,
      body: payload,
    });
  },

  async deleteTrip(id: string): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.trips.detail(id), {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async addItineraryItem(
    tripId: string,
    payload: ItineraryActivityPayload
  ): Promise<ApiEnvelope<ItineraryActivity>> {
    return apiRequest<ItineraryActivity>(API_ENDPOINTS.trips.itinerary(tripId), {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  async updateItineraryItem(
    tripId: string,
    itemId: string,
    payload: ItineraryActivityPayload
  ): Promise<ApiEnvelope<ItineraryActivity>> {
    return apiRequest<ItineraryActivity>(
      API_ENDPOINTS.trips.itineraryItem(tripId, itemId),
      {
        method: 'PUT',
        requiresAuth: true,
        body: payload,
      }
    );
  },

  async deleteItineraryItem(tripId: string, itemId: string): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.trips.itineraryItem(tripId, itemId), {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  // --- Cash on Delivery Bookings ---
  async fetchBookings(): Promise<ApiEnvelope<Booking[]>> {
    return apiRequest<Booking[]>(API_ENDPOINTS.bookings.list, {
      requiresAuth: true,
    });
  },

  async createBooking(payload: CreateBookingPayload): Promise<ApiEnvelope<Booking>> {
    return apiRequest<Booking>(API_ENDPOINTS.bookings.list, {
      method: 'POST',
      requiresAuth: true,
      body: payload,
    });
  },

  async completeBooking(bookingId: string): Promise<ApiEnvelope<Booking>> {
    return apiRequest<Booking>(API_ENDPOINTS.bookings.complete(bookingId), {
      method: 'PATCH',
      requiresAuth: true,
    });
  },

  async fetchAdminDashboardStats(): Promise<ApiEnvelope<AdminDashboardStats>> {
    return apiRequest<AdminDashboardStats>(API_ENDPOINTS.bookings.adminStats, {
      requiresAuth: true,
    });
  },

  async fetchAdminBookings(
    paymentStatus?: PaymentStatus
  ): Promise<ApiEnvelope<AdminBooking[]>> {
    const query = buildQuery({ paymentStatus });
    return apiRequest<AdminBooking[]>(`${API_ENDPOINTS.bookings.adminList}${query}`, {
      requiresAuth: true,
    });
  },

  async confirmCashPaymentAdmin(
    bookingId: string
  ): Promise<ApiEnvelope<AdminBooking>> {
    return apiRequest<AdminBooking>(
      API_ENDPOINTS.bookings.adminConfirmPayment(bookingId),
      {
        method: 'PATCH',
        requiresAuth: true,
      }
    );
  },
};
