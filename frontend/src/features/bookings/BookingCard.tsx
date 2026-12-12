import { Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../design-system/Badge';
import { Button } from '../../design-system/Button';
import { CATEGORY_LABELS, formatCurrency, formatEventDate } from '../../lib/format';
import type { BookingItem } from '../../lib/types';

export function BookingCard({
  booking,
  onRequestCancel,
}: {
  booking: BookingItem;
  onRequestCancel: (booking: BookingItem) => void;
}) {
  const isConfirmed = booking.status === 'CONFIRMED';

  return (
    <article className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tabular text-xs font-semibold text-[var(--text-primary)]">
              {booking.bookingReference}
            </span>
            <Badge tone={isConfirmed ? 'confirmed' : 'cancelled'}>{booking.status}</Badge>
            <Badge tone="neutral">{CATEGORY_LABELS[booking.event.category]}</Badge>
            {booking.event.status === 'ARCHIVED' && <Badge tone="warning">Event Archived</Badge>}
          </div>
          <h3 className="mt-2 font-display text-2xl text-[var(--text-primary)]">
            <Link to={`/events/${booking.event.id}`} className="hover:text-[var(--accent)]">
              {booking.event.name}
            </Link>
          </h3>
        </div>

        <div className="text-right">
          <span className="block text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Total Paid
          </span>
          <span className="font-mono-tabular text-xl font-semibold text-[var(--text-primary)]">
            {formatCurrency(booking.totalPrice)}
          </span>
          <span className="block font-mono-tabular text-xs text-[var(--text-secondary)]">
            {booking.ticketCount} × {formatCurrency(booking.unitPrice)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 text-xs text-[var(--text-secondary)]">
          <p className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            <span>{formatEventDate(booking.event.eventDate)}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
            <span>{booking.event.venue}</span>
          </p>
          <p className="text-[var(--text-muted)]">
            Booked {formatEventDate(booking.bookedAt)}
            {booking.cancelledAt ? ` · Cancelled ${formatEventDate(booking.cancelledAt)}` : ''}
          </p>
        </div>

        {booking.canCancel ? (
          <Button variant="danger" size="sm" onClick={() => onRequestCancel(booking)}>
            Cancel Booking
          </Button>
        ) : (
          isConfirmed && (
            <span className="text-xs text-[var(--text-muted)]">
              Cancellation window closed
            </span>
          )
        )}
      </div>
    </article>
  );
}
