import { ArrowRight, MapPin, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../design-system/Badge';
import {
  CATEGORY_LABELS,
  CATEGORY_PLATE_STYLES,
  formatCurrency,
  formatDateParts,
  isEventStarted,
} from '../../lib/format';
import type { EventItem } from '../../lib/types';

export function EventCard({ event }: { event: EventItem }) {
  const dateParts = formatDateParts(event.eventDate);
  const started = isEventStarted(event.eventDate);
  const soldOut = event.availableSeats === 0;
  const lowSeats = event.availableSeats > 0 && event.availableSeats <= 10;

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-colors hover:border-[var(--border-strong)]">
      <div>
        <div
          className={`flex items-center justify-between px-5 py-4 ${CATEGORY_PLATE_STYLES[event.category]}`}
        >
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-tabular text-xs font-semibold tracking-widest opacity-80">
              {dateParts.month}
            </span>
            <span className="font-display text-3xl leading-none">{dateParts.day}</span>
            <span className="font-mono-tabular text-xs opacity-75">{dateParts.time}</span>
          </div>
          <span className="rounded-sm border border-white/25 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
            {CATEGORY_LABELS[event.category]}
          </span>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
              {event.eventCode}
            </span>
            {started ? (
              <Badge tone="cancelled">Started</Badge>
            ) : soldOut ? (
              <Badge tone="danger">Sold Out</Badge>
            ) : lowSeats ? (
              <Badge tone="warning">{event.availableSeats} left</Badge>
            ) : null}
          </div>

          <h3 className="mt-2 font-display text-2xl leading-snug text-[var(--text-primary)]">
            <Link
              to={`/events/${event.id}`}
              className="hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {event.name}
            </Link>
          </h3>

          <p className="mt-2 line-clamp-2 text-sm text-[var(--text-secondary)]">
            {event.description}
          </p>

          <p className="mt-3 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3.5">
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            From
          </span>
          <span className="font-mono-tabular text-base font-semibold text-[var(--text-primary)]">
            {formatCurrency(event.ticketPrice)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1 font-mono-tabular text-xs text-[var(--text-secondary)] sm:inline-flex">
            <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
            {event.availableSeats}/{event.totalSeats}
          </span>
          <Link
            to={`/events/${event.id}`}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              soldOut || started
                ? 'border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                : 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
            }`}
          >
            {soldOut || started ? 'View Details' : 'Book'}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
