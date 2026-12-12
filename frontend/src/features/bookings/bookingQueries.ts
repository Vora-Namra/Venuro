import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import type { BookingItem, PaginationMeta } from '../../lib/types';
import { eventKeys } from '../events/eventQueries';

export const bookingKeys = {
  me: (page: number) => ['bookings', 'me', page] as const,
};

export function useMyBookings(page = 1) {
  return useQuery({
    queryKey: bookingKeys.me(page),
    queryFn: async () => {
      const res = await apiRequest<BookingItem[]>(`/bookings/me?page=${page}&limit=20`);
      return {
        items: res.data,
        meta: res.meta as PaginationMeta,
      };
    },
  });
}

export function useBookTickets(eventId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { tickets: number; idempotencyKey: string }) => {
      const res = await apiRequest<BookingItem>(`/events/${eventId}/book`, {
        method: 'POST',
        idempotencyKey: params.idempotencyKey,
        body: JSON.stringify({ tickets: params.tickets }),
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: eventKeys.all });
      void qc.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bookingId: string) => {
      const res = await apiRequest<BookingItem>(`/bookings/${bookingId}/cancel`, {
        method: 'POST',
      });
      return res.data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['bookings'] });
      void qc.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}
