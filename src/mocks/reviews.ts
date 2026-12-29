import { Review } from '@/types';

export const MOCK_REVIEWS: Review[] = [
  {
    id: 'rev_1',
    destinationId: 'dest_1',
    userId: 'usr_101',
    userName: 'Elena Vance',
    userAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    title: 'Dawn mist over Ubud & calm coastal evenings',
    comment:
      'Splitting our week between the rice terraces near Sidemen and the quiet cliffs of Uluwatu made every day feel unhurried. Arriving at Tegallalang before 7 AM meant utter stillness.',
    createdAt: '2026-11-12T09:30:00.000Z',
    travelSeason: 'October 2026',
    helpfulCount: 18,
  },
  {
    id: 'rev_2',
    destinationId: 'dest_1',
    userId: 'usr_102',
    userName: 'Marcus Chen',
    userAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    title: 'Unmatched hospitality and ocean craft',
    comment:
      'The water purification ceremony and snorkeling off Nusa Penida were highlights of the year. Book local drivers who know the quiet backroads around Ubud.',
    createdAt: '2026-10-28T15:10:00.000Z',
    travelSeason: 'September 2026',
    helpfulCount: 11,
  },
  {
    id: 'rev_3',
    destinationId: 'dest_1',
    userId: 'usr_103',
    userName: 'Sofia Alverez',
    userAvatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=80',
    rating: 4,
    title: 'Magical scenery, plan ahead for coastal transit',
    comment:
      'Every temple courtyard felt serene, and local warung meals were unforgettable. Give yourself extra time for afternoon transfers near Canggu.',
    createdAt: '2026-10-05T11:45:00.000Z',
    travelSeason: 'August 2026',
    helpfulCount: 7,
  },
  {
    id: 'rev_4',
    destinationId: 'dest_4',
    userId: 'usr_104',
    userName: 'Arthur Pendelton',
    userAvatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    title: 'Quiet autumn maples & morning matcha rituals',
    comment:
      'Walking up Fushimi Inari at sunrise and wandering Philosopher’s Path in late afternoon light felt like stepping into a calm woodblock print.',
    createdAt: '2026-11-22T08:15:00.000Z',
    travelSeason: 'November 2026',
    helpfulCount: 24,
  },
  {
    id: 'rev_5',
    destinationId: 'dest_3',
    userId: 'usr_105',
    userName: 'Claire Moreau',
    userAvatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    title: 'Staying in Imerovigli made all the difference',
    comment:
      'Caldera views from our limestone terrace were breathtaking without the Oia bottlenecks. The morning ridge walk between Fira and Oia is unmissable.',
    createdAt: '2026-09-18T17:20:00.000Z',
    travelSeason: 'September 2026',
    helpfulCount: 15,
  },
  {
    id: 'rev_6',
    destinationId: 'dest_9',
    userId: 'usr_106',
    userName: 'Luca Bellini',
    userAvatar:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    title: 'Ravello gardens & ferries over coastal traffic',
    comment:
      'Taking ferries between Amalfi and Positano kept every afternoon breezy. Villa Cimbrone at golden hour is pure cinema.',
    createdAt: '2026-09-02T14:00:00.000Z',
    travelSeason: 'June 2026',
    helpfulCount: 19,
  },
  {
    id: 'rev_7',
    destinationId: 'dest_2',
    userId: 'usr_107',
    userName: 'Hannah Lindqvist',
    userAvatar:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=240&q=80',
    rating: 5,
    title: 'Clockwork trains and wildflower ridge trails',
    comment:
      'Everything from mountain cogwheels to wooden chalets ran effortlessly. Watching the alpenglow fade off the Matterhorn from Gornergrat will stay with us forever.',
    createdAt: '2026-08-19T12:10:00.000Z',
    travelSeason: 'July 2026',
    helpfulCount: 13,
  },
];
