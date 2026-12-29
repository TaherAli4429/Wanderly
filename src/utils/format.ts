import { Review } from '@/types';

export const DEFAULT_CURRENCY_CODE = 'INR' as const;
export const DEFAULT_CURRENCY_SYMBOL = '₹' as const;

const inrCurrencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: DEFAULT_CURRENCY_CODE,
  maximumFractionDigits: 0,
});

const indianNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatIndianNumber(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return indianNumberFormatter.format(safeAmount);
}

export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return inrCurrencyFormatter.format(safeAmount);
}

export function formatPricePerPerson(amount: number): string {
  return `${formatCurrency(amount)} / person`;
}

export function formatRating(rating: number): string {
  return rating.toFixed(2).replace(/\.00$/, '.0').replace(/(\.\d)0$/, '$1');
}

export function formatRelativeDay(isoDate: string): 'Today' | 'Yesterday' | 'Earlier' {
  const date = new Date(isoDate);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return 'Earlier';
}

export function formatDisplayDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startIso} – ${endIso}`;
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const startLabel = start.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endLabel = end.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${startLabel} – ${endLabel}`;
}

export interface RatingBucket {
  stars: number;
  count: number;
  percentage: number;
}

export function computeRatingDistribution(reviews: Review[]): RatingBucket[] {
  const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const review of reviews) {
    const rounded = Math.min(5, Math.max(1, Math.round(review.rating)));
    counts[rounded] += 1;
  }
  const total = reviews.length || 1;
  return [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts[stars],
    percentage: reviews.length === 0 ? 0 : Math.round((counts[stars] / total) * 100),
  }));
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'W';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
