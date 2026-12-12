import { useState } from 'react';
import { CheckCircle2, Minus, Plus, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../design-system/Button';
import { Alert } from '../../design-system/Feedback';
import { ApiClientError } from '../../lib/apiClient';
import { calculateDecimalTotal, formatCurrency, isEventStarted } from '../../lib/format';
import type { BookingItem, EventItem } from '../../lib/types';
import { useAuth } from '../auth/useAuth';
import { useBookTickets } from './bookingQueries';

function createAttemptKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function BookingPanel({
  event,
  isPreviewFallback = false,
}: {
  event: EventItem;
  isPreviewFallback?: boolean;
}) {
  const { user } = useAuth();
  const [tickets, setTickets] = useState(1);
  const [idempotencyKey, setIdempotencyKey] = useState(createAttemptKey);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const bookMutation = useBookTickets(event.id);

  const started = isEventStarted(event.eventDate);
  const archived = event.status === 'ARCHIVED';
  const soldOut = event.availableSeats === 0;
  const maxSelectable = Math.max(1, event.availableSeats);
  const isDisabled = started || archived || soldOut || isPreviewFallback;

  const updateTickets = (next: number) => {
    const clamped = Math.max(1, Math.min(maxSelectable, Math.trunc(next)));
    setTickets(clamped);
    setIdempotencyKey(createAttemptKey());
    setConfirmedBooking(null);
  };

  const handleBook = async () => {
    try {
      const booking = await bookMutation.mutateAsync({
        tickets,
        idempotencyKey,
      });
      setConfirmedBooking(booking);
      setIdempotencyKey(createAttemptKey());
    } catch {
      // Error rendered cleanly via bookMutation.error
    }
  };

  const previewTotal = calculateDecimalTotal(event.ticketPrice, tickets);
  const occupancyPct =
    event.totalSeats > 0
      ? Math.round(((event.totalSeats - event.availableSeats) / event.totalSeats) * 100)
      : 100;

  return (
    <aside className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
      <div className="border-b border-[var(--border-subtle)] pb-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Box Office
        </span>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="font-mono-tabular text-3xl font-semibold text-[var(--text-primary)]">
            {formatCurrency(event.ticketPrice)}
          </span>
          <span className="text-xs text-[var(--text-secondary)]">per ticket</span>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-secondary)]">Seat availability</span>
          <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
            {event.availableSeats} / {event.totalSeats} remaining
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
          <div
            className="h-full bg-[var(--text-primary)] transition-all"
            style={{ width: `${occupancyPct}%` }}
          />
        </div>
      </div>

      {isPreviewFallback && (
        <div className="mt-4">
          <Alert tone="info">
            Preview mode: connect the live database to place real ticket reservations.
          </Alert>
        </div>
      )}

      {archived && (
        <div className="mt-4">
          <Alert tone="info">This event has been archived and is closed for booking.</Alert>
        </div>
      )}

      {!archived && started && (
        <div className="mt-4">
          <Alert tone="info">This event has already started. Ticket sales are closed.</Alert>
        </div>
      )}

      {!archived && !started && soldOut && (
        <div className="mt-4">
          <Alert tone="error">Sold out — no remaining seats are currently available.</Alert>
        </div>
      )}

      {bookMutation.isError && (
        <div className="mt-4">
          <Alert tone="error">
            {bookMutation.error instanceof ApiClientError
              ? bookMutation.error.message
              : 'Unable to complete booking. Please try again.'}
          </Alert>
        </div>
      )}

      {confirmedBooking && (
        <div className="mt-4 rounded-md border border-[#c3e4d1] bg-[var(--status-confirmed-bg)] p-4 text-sm text-[var(--status-confirmed-fg)]">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Booking Confirmed</span>
          </div>
          <p className="mt-1 font-mono-tabular text-xs">
            Reference: <strong>{confirmedBooking.bookingReference}</strong>
          </p>
          <p className="mt-1 text-xs">
            {confirmedBooking.ticketCount} ticket(s) — Total{' '}
            {formatCurrency(confirmedBooking.totalPrice)}
          </p>
          <Link
            to="/bookings"
            className="mt-2 inline-block text-xs font-semibold underline underline-offset-2"
          >
            View in My Bookings
          </Link>
        </div>
      )}

      <div className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="ticket-quantity"
            className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            Ticket quantity
          </label>
          <div className="mt-2 flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Decrease tickets"
              disabled={isDisabled || tickets <= 1}
              onClick={() => updateTickets(tickets - 1)}
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
            <input
              id="ticket-quantity"
              type="number"
              min={1}
              max={maxSelectable}
              step={1}
              disabled={isDisabled}
              value={tickets}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (Number.isInteger(val) && val >= 1) {
                  updateTickets(val);
                }
              }}
              className="w-20 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-center font-mono-tabular text-sm font-semibold"
            />
            <Button
              variant="secondary"
              size="sm"
              aria-label="Increase tickets"
              disabled={isDisabled || tickets >= maxSelectable}
              onClick={() => updateTickets(tickets + 1)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
          <span className="text-sm text-[var(--text-secondary)]">Total due</span>
          <span className="font-mono-tabular text-xl font-semibold text-[var(--text-primary)]">
            {formatCurrency(previewTotal)}
          </span>
        </div>

        {user ? (
          <Button
            className="w-full"
            size="lg"
            disabled={isDisabled}
            isLoading={bookMutation.isPending}
            onClick={handleBook}
          >
            <Ticket className="h-4 w-4" aria-hidden="true" />
            {soldOut
              ? 'Sold Out'
              : started
                ? 'Sales Closed'
                : `Book ${tickets} Ticket${tickets > 1 ? 's' : ''}`}
          </Button>
        ) : (
          <Link
            to="/login"
            state={{ from: `/events/${event.id}` }}
            className="inline-flex w-full items-center justify-center rounded-md bg-[var(--text-primary)] px-6 py-3 text-sm font-medium text-white hover:bg-black"
          >
            Sign in to book tickets
          </Link>
        )}
      </div>
    </aside>
  );
}
