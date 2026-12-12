import { Users } from 'lucide-react';
import { Badge } from '../../design-system/Badge';
import { Alert, EmptyState, Skeleton } from '../../design-system/Feedback';
import { Modal } from '../../design-system/Modal';
import { formatCurrency, formatEventDate } from '../../lib/format';
import type { EventItem } from '../../lib/types';
import { useAdminEventBookings } from './adminQueries';

export function EventBookingsModal({
  event,
  onClose,
}: {
  event: EventItem | null;
  onClose: () => void;
}) {
  const { data, isLoading, isError, error } = useAdminEventBookings(event?.id ?? null);

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title="Event Bookings & Attendees"
      description={
        event
          ? `${event.name} (${event.eventCode}) — seat inventory and attendee reservations`
          : undefined
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : isError ? (
        <Alert tone="error">
          {error instanceof Error ? error.message : 'Unable to load bookings for this event.'}
        </Alert>
      ) : data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-center">
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Booked
              </span>
              <span className="font-mono-tabular text-lg font-semibold text-[var(--text-primary)]">
                {data.event.bookedSeats}
              </span>
            </div>
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Available
              </span>
              <span className="font-mono-tabular text-lg font-semibold text-[var(--text-primary)]">
                {data.event.availableSeats}
              </span>
            </div>
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                Capacity
              </span>
              <span className="font-mono-tabular text-lg font-semibold text-[var(--text-primary)]">
                {data.event.totalSeats}
              </span>
            </div>
          </div>

          {data.bookings.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" aria-hidden="true" />}
              title="No bookings yet"
              description="No attendees have reserved seats for this event yet."
            />
          ) : (
            <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {data.bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {b.user.name}{' '}
                      <span className="font-normal text-[var(--text-muted)]">({b.user.email})</span>
                    </p>
                    <p className="mt-0.5 font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                      {b.bookingReference} · {formatEventDate(b.bookedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                      {b.ticketCount} seat{b.ticketCount > 1 ? 's' : ''} ·{' '}
                      {formatCurrency(b.totalPrice)}
                    </span>
                    <Badge tone={b.status === 'CONFIRMED' ? 'confirmed' : 'cancelled'}>
                      {b.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
