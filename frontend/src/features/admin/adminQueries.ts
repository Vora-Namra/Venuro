import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/apiClient';
import type { AdminEventBookingsReport, AdminUserSummary, PaginationMeta } from '../../lib/types';

export const adminKeys = {
  users: (page: number) => ['admin', 'users', page] as const,
  eventBookings: (eventId: string) => ['admin', 'event-bookings', eventId] as const,
};

export function useAdminUsers(page = 1, enabled = true) {
  return useQuery({
    queryKey: adminKeys.users(page),
    enabled,
    queryFn: async () => {
      const res = await apiRequest<AdminUserSummary[]>(`/admin/users?page=${page}&limit=25`);
      return {
        items: res.data,
        meta: res.meta as PaginationMeta,
      };
    },
  });
}

export function useAdminEventBookings(eventId: string | null) {
  return useQuery({
    queryKey: adminKeys.eventBookings(eventId ?? ''),
    enabled: Boolean(eventId),
    queryFn: async () => {
      const res = await apiRequest<AdminEventBookingsReport>(`/events/${eventId}/bookings`);
      return res.data;
    },
  });
}
