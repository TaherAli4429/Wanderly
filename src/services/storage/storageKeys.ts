export const SECURE_STORAGE_KEYS = {
  accessToken: 'wanderly_access_token',
  refreshToken: 'wanderly_refresh_token',
  userData: 'wanderly_user_data',
  rememberedEmail: 'wanderly_remembered_email',
  rememberMeEnabled: 'wanderly_remember_me',
} as const;

export const PREFERENCE_STORAGE_KEYS = {
  hasCompletedOnboarding: 'wanderly_onboarding_done',
  themePreference: 'wanderly_theme_preference',
  notificationSettings: 'wanderly_notification_settings',
  wishlistIds: 'wanderly_wishlist_ids',
  recentSearches: 'wanderly_recent_searches',
  recentlyViewedIds: 'wanderly_recently_viewed_ids',
  tripsData: 'wanderly_trips_data',
  reviewsData: 'wanderly_reviews_data',
  notificationsData: 'wanderly_notifications_data',
} as const;
