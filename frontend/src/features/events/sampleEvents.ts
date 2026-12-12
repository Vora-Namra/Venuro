import type { EventItem, PaginationMeta } from '../../lib/types';
import type { EventSearchParams } from './eventQueries';

export const SAMPLE_UPCOMING_EVENTS: EventItem[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    eventCode: 'VEN-CONC-2027',
    name: 'Midnight Brass & Strings Symphony',
    description:
      'An intimate candlelit evening featuring a 32-piece chamber orchestra performing contemporary brass and string arrangements.',
    venue: 'Royal Conservatory Hall',
    category: 'CONCERT',
    eventDate: '2027-02-14T19:30:00.000Z',
    ticketPrice: '85.00',
    totalSeats: 240,
    availableSeats: 186,
    status: 'ACTIVE',
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    eventCode: 'VEN-CHAR-2027',
    name: 'Harbor Light Charity Benefit Concert',
    description:
      'Annual benefit showcase uniting acoustic ensembles and guest soloists to fund community youth music programs and instruments.',
    venue: 'Waterfront Pavilion',
    category: 'FESTIVAL',
    eventDate: '2027-03-06T18:00:00.000Z',
    ticketPrice: '120.00',
    totalSeats: 180,
    availableSeats: 142,
    status: 'ACTIVE',
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    eventCode: 'VEN-CONF-2027',
    name: 'Craft & Systems Engineering Forum',
    description:
      'A single-track gathering of principal engineers and architects exploring evolutionary design, database reliability, and TDD.',
    venue: 'Mercantile Civic Center',
    category: 'CONFERENCE',
    eventDate: '2027-04-22T09:00:00.000Z',
    ticketPrice: '195.00',
    totalSeats: 300,
    availableSeats: 215,
    status: 'ACTIVE',
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    eventCode: 'VEN-THTR-2027',
    name: 'The Glass Conservatory — Opening Night',
    description:
      'A newly commissioned stage drama set in a botanical archive, followed by an onstage conversation with the cast.',
    venue: 'Alder Street Playhouse',
    category: 'THEATRE',
    eventDate: '2027-05-15T20:00:00.000Z',
    ticketPrice: '65.00',
    totalSeats: 120,
    availableSeats: 94,
    status: 'ACTIVE',
    createdAt: '2026-12-12T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
  },
];

export function filterSampleEvents(params: EventSearchParams): {
  items: EventItem[];
  meta: PaginationMeta;
} {
  let list = [...SAMPLE_UPCOMING_EVENTS];

  if (params.q?.trim()) {
    const q = params.q.trim().toLowerCase();
    list = list.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.eventCode.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q),
    );
  }
  if (params.venue?.trim()) {
    const v = params.venue.trim().toLowerCase();
    list = list.filter((e) => e.venue.toLowerCase().includes(v));
  }
  if (params.category) {
    list = list.filter((e) => e.category === params.category);
  }
  if (params.startDate) {
    const startMs = new Date(params.startDate).getTime();
    list = list.filter((e) => new Date(e.eventDate).getTime() >= startMs);
  }
  if (params.endDate) {
    const endMs = new Date(`${params.endDate}T23:59:59.999Z`).getTime();
    list = list.filter((e) => new Date(e.eventDate).getTime() <= endMs);
  }
  if (params.minPrice?.trim()) {
    const min = Number(params.minPrice);
    if (Number.isFinite(min)) list = list.filter((e) => Number(e.ticketPrice) >= min);
  }
  if (params.maxPrice?.trim()) {
    const max = Number(params.maxPrice);
    if (Number.isFinite(max)) list = list.filter((e) => Number(e.ticketPrice) <= max);
  }

  list.sort((a, b) => {
    let cmp = 0;
    if (params.sortBy === 'eventDate') {
      cmp = new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
    } else if (params.sortBy === 'ticketPrice') {
      cmp = Number(a.ticketPrice) - Number(b.ticketPrice);
    } else {
      cmp = a.name.localeCompare(b.name);
    }
    return params.sortOrder === 'desc' ? -cmp : cmp;
  });

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / params.limit));
  const start = (params.page - 1) * params.limit;
  return {
    items: list.slice(start, start + params.limit),
    meta: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages,
    },
  };
}
