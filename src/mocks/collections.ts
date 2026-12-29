import { EditorialCollection } from '@/types';

export const EDITORIAL_COLLECTIONS: EditorialCollection[] = [
  {
    id: 'col_islands',
    title: 'Sunlit Islands & Coves',
    subtitle: 'Whitewashed cliffs, turquoise reefs, and unhurried sea breezes.',
    countLabel: '6 Destinations',
    categoryFilter: 'Beaches',
    imageUrl:
      'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'col_peaks',
    title: 'High-Altitude Sanctuaries',
    subtitle: 'Glacial rails, timber chalets, and emerald mountain trails.',
    countLabel: '5 Destinations',
    categoryFilter: 'Mountains',
    imageUrl:
      'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'col_culture',
    title: 'Living Craft & Heritage',
    subtitle: 'Ancient riads, cedar temples, and ancestral market tables.',
    countLabel: '5 Destinations',
    categoryFilter: 'Cultural',
    imageUrl:
      'https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'col_resorts',
    title: 'Private Luxury Sanctuaries',
    subtitle: 'Overwater villas, cliff terraces, and serene desert minimalism.',
    countLabel: '4 Destinations',
    categoryFilter: 'Resorts',
    imageUrl:
      'https://images.unsplash.com/photo-1589197331516-4d84b72ebde3?auto=format&fit=crop&w=900&q=80',
  },
];

export const CONCIERGE_PROMO = {
  eyebrow: 'SEASONAL CONCIERGE',
  title: 'Craft a custom multi-day itinerary in seconds',
  subtitle: 'Organize destinations, stays, daily pacing, and shared travel budgets in one calm workspace.',
  ctaLabel: 'Open Trip Planner',
  imageUrl:
    'https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1000&q=80',
};

export const SECONDARY_PROMO = {
  eyebrow: 'AUTUMN — WINTER ARCHIVE',
  title: 'Curated private sanctuaries under open horizons',
  subtitle: 'Filter overwater retreats, alpine rifugios, and heritage city stays calibrated by season.',
  ctaLabel: 'Browse Luxury & Resorts',
  categoryFilter: 'Resorts' as const,
};
