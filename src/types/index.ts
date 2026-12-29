export type DestinationCategory =
  | 'All'
  | 'Beaches'
  | 'Mountains'
  | 'Cities'
  | 'Adventure'
  | 'Resorts'
  | 'Camping'
  | 'Cultural';

export interface WeatherInfo {
  tempC: number;
  condition: string;
  humidity: string;
  wind: string;
  seasonSummary: string;
}

export interface BudgetBreakdown {
  flights: number;
  stayPerNight: number;
  diningDaily: number;
  activitiesDaily: number;
  currency: string;
  recommendedDays: number;
}

export interface AttractionItem {
  id: string;
  name: string;
  type: string;
  duration: string;
  summary: string;
}

export interface Destination {
  id: string;
  name: string;
  country: string;
  region: string;
  category: Exclude<DestinationCategory, 'All'>;
  imageUrl: string;
  galleryUrls: string[];
  blurhash: string;
  tags?: string[];
  rating: number;
  reviewsCount: number;
  pricePerPerson: number;
  priceLabel: string;
  durationLabel: string;
  tagline: string;
  description: string;
  highlights: string[];
  bestTimeToVisit: string;
  weather: WeatherInfo;
  attractions: AttractionItem[];
  thingsToDo: string[];
  travelTips: string[];
  budget: BudgetBreakdown;
  isFeatured: boolean;
  isTrending: boolean;
  isRecommended: boolean;
  popularityScore: number;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  profileImage?: string;
  bio?: string;
  homeCity?: string;
  isActive: boolean;
  isVerified: boolean;
  isAdmin?: boolean;
  createdAt: string;
  tripsCount: number;
  savedCount: number;
  reviewsCount: number;
}

export interface Review {
  id: string;
  destinationId: string;
  userId: string | null;
  userName: string;
  userAvatar?: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  travelSeason: string;
  helpfulCount: number;
}

export type NotificationCategory =
  | 'recommendation'
  | 'wishlist'
  | 'promo'
  | 'reminder';

export interface AppNotification {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  destinationId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ItineraryActivity {
  id: string;
  day: number;
  time: string;
  title: string;
  location: string;
  category: 'stay' | 'dining' | 'explore' | 'transit';
  notes?: string;
}

export interface Trip {
  id: string;
  destinationId: string | null;
  destinationName: string;
  country: string;
  coverImage: string;
  title: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budgetTotal: number;
  status: 'upcoming' | 'past';
  itinerary: ItineraryActivity[];
}

export type BookingPaymentMethod = 'cash_on_delivery';
export type BookingStatus = 'confirmed' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid';

export interface Booking {
  id: string;
  bookingReference: string;
  tripId: string | null;
  destinationId: string | null;
  destinationName: string;
  country: string;
  tripTitle: string;
  startDate: string;
  endDate: string;
  travelers: number;
  totalAmount: number;
  currency: string;
  paymentMethod: BookingPaymentMethod;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  notes?: string | null;
  completedAt?: string | null;
  cashReceivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBooking extends Booking {
  customerId: string;
  customerName: string;
  customerEmail: string;
}

export interface AdminDashboardStats {
  totalBookings: number;
  pendingCodPayments: number;
  paidPayments: number;
  totalCashCollected: number;
}

export interface FavoriteItem {
  id: string;
  destinationId: string;
  createdAt: string;
  destination: Destination;
}

export interface FavoriteStatus {
  destinationId: string;
  isSaved: boolean;
  favoriteId?: string | null;
  createdAt?: string | null;
}

export interface CategorySummary {
  name: string;
  count: number;
}

export interface EditorialCollection {
  id: string;
  title: string;
  subtitle: string;
  countLabel: string;
  categoryFilter: DestinationCategory;
  imageUrl: string;
}

export interface OnboardingSlideData {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  locationCaption: string;
  imageUrl: string;
}

export type SortOption = 'popular' | 'rating' | 'price_asc' | 'price_desc';

export type PriceRangeFilter = 'all' | 'under_550' | '550_to_750' | 'over_750';

export interface ExploreFilters {
  query: string;
  category: DestinationCategory;
  minRating: number;
  priceRange: PriceRangeFilter;
  maxPrice: number | null;
  region: string;
  sortBy: SortOption;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface NotificationSettings {
  tripReminders: boolean;
  wishlistAlerts: boolean;
  editorialPicks: boolean;
  promotionalOffers: boolean;
}
