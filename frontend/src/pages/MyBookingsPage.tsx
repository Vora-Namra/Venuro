import { useState } from 'react';
import { Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, EmptyState, Skeleton } from '../design-system/Feedback';
import { BookingCard } from '../features/bookings/BookingCard';
import { CancelConfirmationModal } from '../features/bookings/CancelConfirmationModal';
import { useCancelBooking, useMyBookings } from '../features/bookings/bookingQueries';
import { ApiClientError } from '../lib/apiClient';
import type { BookingItem } from '../lib/types';

export function MyBookingsPage() {
  const { data, isLoading, isError, error } = useMyBookings(1);
  const cancelMutation = useCancelBooking();
  const [selectedForCancel, setSelectedForCancel] = useState<BookingItem | null>(null);
  const [cancelBanner, setCancelBanner] = useState<string | null>(null);

  const handleConfirmCancel = async () => {
    if (!selectedForCancel) return;
    try {
      const updated = await cancelMutation.mutateAsync(selectedForCancel.id);
      setCancelBanner(
        `Booking ${updated.bookingReference} cancelled. ${updated.ticketCount} ticket(s) returned to inventory.`,
      );
      setSelectedForCancel(null);
    } catch {
      // Displayed inside modal
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
          Attendee Ledger
        </p>
        <h1 className="mt-1 font-display text-4xl text-[var(--text-primary)]">My Bookings</h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          View confirmed passes, booking references, and cancel upcoming reservations before start
          time.
        </p>
      </div>

      {cancelBanner && <Alert tone="success">{cancelBanner}</Alert>}

      {isError && (
        <Alert tone="error" title="Could not load bookings">
          {error instanceof Error ? error.message : 'Please try again shortly.'}
        </Alert>
      )}

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          title="No bookings yet"
          description="Explore upcoming concerts, conferences, and theatre performances to reserve your first seats."
          action={
            <Link
              to="/"
              className="inline-flex items-center rounded-md bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Browse upcoming events
            </Link>
          }
        />
      ) : data ? (
        <div className="space-y-4">
          {data.items.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              onRequestCancel={(b) => {
                cancelMutation.reset();
                setSelectedForCancel(b);
              }}
            />
          ))}
        </div>
      ) : null}

      <CancelConfirmationModal
        booking={selectedForCancel}
        isPending={cancelMutation.isPending}
        errorMessage={
          cancelMutation.isError
            ? cancelMutation.error instanceof ApiClientError
              ? cancelMutation.error.message
              : 'Unable to cancel booking.'
            : null
        }
        onConfirm={() => void handleConfirmCancel()}
        onClose={() => setSelectedForCancel(null)}
      />
    </div>
  );
}
