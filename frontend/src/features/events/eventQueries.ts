import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiClientError, apiRequest } from '../../lib/apiClient';
import type { EventCategory, EventItem, PaginationMeta } from '../../lib/types';
import { SAMPLE_UPCOMING_EVENTS, filterSampleEvents } from './sampleEvents';

export interface EventSearchParams {
  q?: string;
  venue?: string;
  category?: EventCategory | '';
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  page: number;
  limit: number;
  sortBy: 'eventDate' | 'ticketPrice' | 'name';
  sortOrder: 'asc' | 'desc';
}

export const eventKeys = {
  all: ['events'] as const,
  search: (params: EventSearchParams) => ['events', 'search', params] as const,
  detail: (id: string) => ['events', 'detail', id] as const,
  admin: (page: number) => ['events', 'admin', page] as const,
};

function buildSearchQuery(params: EventSearchParams): string {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page));
  qs.set('limit', String(params.limit));
  qs.set('sortBy', params.sortBy);
  qs.set('sortOrder', params.sortOrder);

  if (params.q?.trim()) qs.set('q', params.q.trim());
  if (params.venue?.trim()) qs.set('venue', params.venue.trim());
  if (params.category) qs.set('category', params.category);
  if (params.startDate) qs.set('startDate', new Date(params.startDate).toISOString());
  if (params.endDate) qs.set('endDate', new Date(`${params.endDate}T23:59:59.999Z`).toISOString());
  if (params.minPrice?.trim()) qs.set('minPrice', params.minPrice.trim());
  if (params.maxPrice?.trim()) qs.set('maxPrice', params.maxPrice.trim());

  const hasFilters = Boolean(
    params.q?.trim() ||
    params.venue?.trim() ||
    params.category ||
    params.startDate ||
    params.endDate ||
    params.minPrice?.trim() ||
    params.maxPrice?.trim(),
  );

  return hasFilters ? `/events/search?${qs.toString()}` : `/events?${qs.toString()}`;
}

export function useUpcomingEvents(params: EventSearchParams) {
  return useQuery({
    queryKey: eventKeys.search(params),
    queryFn: async () => {
      try {
        const res = await apiRequest<EventItem[]>(buildSearchQuery(params));
        return {
          items: res.data,
          meta: res.meta as PaginationMeta,
          isPreviewFallback: false,
        };
      } catch (err) {
        // Only fall back to sample preview catalog when the API/DB is unreachable (network or 5xx)
        if (!(err instanceof ApiClientError) || err.status >= 500) {
          const fallback = filterSampleEvents(params);
          return {
            ...fallback,
            isPreviewFallback: true,
          };
        }
        throw err;
      }
    },
  });
}

export function useEventDetail(id: string | undefined) {
  return useQuery({
    queryKey: eventKeys.detail(id ?? ''),
    enabled: Boolean(id),
    queryFn: async () => {
      try {
        const res = await apiRequest<EventItem>(`/events/${id}`);
        return { event: res.data, isPreviewFallback: false };
      } catch (err) {
        if (!(err instanceof ApiClientError) || err.status >= 500) {
          const sample = SAMPLE_UPCOMING_EVENTS.find((e) => e.id === id);
          if (sample) {
            return { event: sample, isPreviewFallback: true };
          }
        }
        throw err;
      }
    },
  });
}

export function useAdminEvents(page: number) {
  return useQuery({
    queryKey: eventKeys.admin(page),
    queryFn: async () => {
      const res = await apiRequest<EventItem[]>(`/events/admin/all?page=${page}&limit=20`);
      return {
        items: res.data,
        meta: res.meta as PaginationMeta,
      };
    },
  });
}

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDate: string;
  ticketPrice: string;
  totalSeats: number;
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EventMutationPayload) => {
      const res = await apiRequest<EventItem>('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useUpdateEvent(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<EventMutationPayload>) => {
      const res = await apiRequest<EventItem>(`/events/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useAddSeats(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (seats: number) => {
      const res = await apiRequest<EventItem>(`/events/${id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest<{ id: string; action: 'ARCHIVED' | 'DELETED' }>(
        `/events/${id}`,
        { method: 'DELETE' },
      );
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}
