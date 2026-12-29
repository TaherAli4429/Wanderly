import { AppNotification } from '@/types';

const now = Date.now();
const hour = 60 * 60 * 1000;
const day = 24 * hour;

export const MOCK_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif_1',
    userId: 'usr_demo',
    category: 'reminder',
    title: 'Kyoto ryokan window opening soon',
    message:
      'Spring reservations for traditional Higashiyama machiya stays open in 5 days for your April itinerary.',
    destinationId: 'dest_4',
    isRead: false,
    createdAt: new Date(now - 2 * hour).toISOString(),
  },
  {
    id: 'notif_2',
    userId: 'usr_demo',
    category: 'wishlist',
    title: 'Santorini caldera ferry schedule updated',
    message:
      'Morning high-speed ferry timings between Santorini and nearby Cycladic islands are now available.',
    destinationId: 'dest_3',
    isRead: false,
    createdAt: new Date(now - 5 * hour).toISOString(),
  },
  {
    id: 'notif_3',
    userId: 'usr_demo',
    category: 'recommendation',
    title: 'Editorial Pick: Autumn foliage in Oaxaca',
    message:
      'Curated for your Cultural interest—discover Zapotec hilltop ruins and artisan weaving valleys.',
    destinationId: 'dest_11',
    isRead: false,
    createdAt: new Date(now - 1 * day - 3 * hour).toISOString(),
  },
  {
    id: 'notif_4',
    userId: 'usr_demo',
    category: 'promo',
    title: 'Concierge Preview: Early-season alpine rails',
    message:
      'Compare Glacier Express panoramic segments and off-peak Zermatt chalets for summer 2027.',
    destinationId: 'dest_2',
    isRead: true,
    createdAt: new Date(now - 3 * day).toISOString(),
  },
];
