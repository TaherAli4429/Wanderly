import { DestinationCategory, PriceRangeFilter, SortOption } from '@/types';
import { formatCurrency } from '@/utils/format';

import Constants from 'expo-constants';
import { Platform } from 'react-native';

function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/\/api\/v\d+$/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/api/v1`;
}

function resolveDefaultApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();

  if (Platform.OS === 'web') {
    if (configured) {
      return normalizeApiBaseUrl(configured);
    }
    if (__DEV__ && typeof window !== 'undefined' && window.location?.hostname) {
      const host = window.location.hostname;
      if (host === 'localhost' || host === '127.0.0.1') {
        return 'http://localhost:8000/api/v1';
      }
      if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) {
        return `http://${host}:8000/api/v1`;
      }
    }
    return __DEV__
      ? 'http://localhost:8000/api/v1'
      : 'https://wanderly-v2-api.onrender.com/api/v1';
  }

  // Native (Android / iOS Expo Go): never target localhost/loopback in dev mode.
  if (configured && !/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configured)) {
    return normalizeApiBaseUrl(configured);
  }

  if (__DEV__) {
    const expoGoDebuggerHost =
      Constants.expoConfig?.hostUri ??
      (Constants as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig
        ?.debuggerHost;
    if (expoGoDebuggerHost) {
      const host = expoGoDebuggerHost.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return `http://${host}:8000/api/v1`;
      }
    }
    return 'http://10.10.5.135:8000/api/v1';
  }

  return 'https://wanderly-v2-api.onrender.com/api/v1';
}

export const APP_CONFIG = {
  name: 'Wanderly',
  tagline: 'Discover the world, your way.',
  version: '2.0.0',
  apiBaseUrl: resolveDefaultApiBaseUrl(),
} as const;

export const CATEGORIES: { id: DestinationCategory; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Beaches', label: 'Beaches' },
  { id: 'Mountains', label: 'Mountains' },
  { id: 'Cities', label: 'Cities' },
  { id: 'Adventure', label: 'Adventure' },
  { id: 'Cultural', label: 'Cultural' },
  { id: 'Resorts', label: 'Resorts' },
  { id: 'Camping', label: 'Camping' },
];

export const REGIONS = [
  'All Regions',
  'Asia',
  'Europe',
  'North America',
  'South America',
  'Africa',
  'Middle East',
  'Oceania',
] as const;

export const PRICE_FILTERS: { id: PriceRangeFilter; label: string }[] = [
  { id: 'all', label: 'Any Budget' },
  { id: 'under_550', label: `Under ${formatCurrency(550)}` },
  { id: '550_to_750', label: `${formatCurrency(550)} – ${formatCurrency(750)}` },
  { id: 'over_750', label: `${formatCurrency(750)}+` },
];

export const RATING_FILTERS: { value: number; label: string }[] = [
  { value: 0, label: 'All' },
  { value: 4.5, label: '4.5+' },
  { value: 4.8, label: '4.8+' },
  { value: 4.9, label: '4.9+' },
];

export const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'popular', label: 'Most Popular' },
  { id: 'rating', label: 'Highest Rated' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
];

export const POPULAR_SEARCHES = [
  'Bali',
  'Kyoto',
  'Santorini',
  'Dolomites',
  'Bora Bora',
  'Lisbon',
  'Machu Picchu',
  'Maldives',
] as const;

export const TERMS_AND_CONDITIONS = {
  title: 'Terms & Conditions',
  body: 'By using Wanderly, you agree to our travel booking policies, privacy rules, and community guidelines. All destination details, pricing, and ratings shown in this demo are for preview purposes.',
  details: [
    'Local Concierge Preview: Trip plans, saved destinations, and traveler reviews are stored locally on your device until connected to the live FastAPI backend.',
    'Privacy & Security: Authentication tokens and remembered preferences are handled via encrypted platform storage where supported.',
    'Community Guidelines: Reviews must reflect genuine travel perspectives and remain respectful of local cultures and hosts.',
  ],
} as const;

export const AUTH_HERO_IMAGES = {
  login:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
  register:
    'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80',
} as const;
