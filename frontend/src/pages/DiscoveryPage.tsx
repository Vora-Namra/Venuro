import { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  MapPin,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../design-system/Badge';
import { Button } from '../design-system/Button';
import { Alert, EmptyState, Skeleton } from '../design-system/Feedback';
import { useAuth } from '../features/auth/useAuth';
import { EventCard } from '../features/events/EventCard';
import { EventFilters } from '../features/events/EventFilters';
import { useUpcomingEvents, type EventSearchParams } from '../features/events/eventQueries';
import { CATEGORY_LABELS, formatCurrency, formatEventDate } from '../lib/format';

const DEFAULT_FILTERS: EventSearchParams = {
  q: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  page: 1,
  limit: 9,
  sortBy: 'eventDate',
  sortOrder: 'asc',
};

export function DiscoveryPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<EventSearchParams>(DEFAULT_FILTERS);
  const { data, isLoading, isError, error } = useUpcomingEvents(filters);

  const featuredEvent =
    filters.page === 1 && !filters.q && !filters.category ? data?.items[0] : undefined;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <section className="grid grid-cols-1 items-end gap-8 border-b border-[var(--border-subtle)] pb-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Curated Season
          </p>
          <h1 className="mt-2 font-display text-4xl leading-[1.08] text-[var(--text-primary)] sm:text-6xl">
            Live performances, talks &amp; gatherings worth showing up for.
          </h1>
          <p className="mt-4 max-w-xl text-base text-[var(--text-secondary)]">
            Browse verified upcoming events with real-time seat inventory, instant booking
            references, and transparent cancellation before curtain time.
          </p>
        </div>

        {featuredEvent && (
          <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <Badge tone="accent">Featured Next</Badge>
              <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                {CATEGORY_LABELS[featuredEvent.category]}
              </span>
            </div>
            <h2 className="mt-3 font-display text-3xl text-[var(--text-primary)]">
              {featuredEvent.name}
            </h2>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {featuredEvent.venue} · {formatEventDate(featuredEvent.eventDate)}
            </p>
            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
              <span className="font-mono-tabular text-lg font-semibold">
                {formatCurrency(featuredEvent.ticketPrice)}
              </span>
              <Link
                to={`/events/${featuredEvent.id}`}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-black"
              >
                Reserve Seats
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {user?.role === 'ADMIN' && (
        <section
          aria-label="Organizer Dashboard Quick Access"
          className="flex flex-col items-start justify-between gap-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Organizer Workspace
            </p>
            <h2 className="mt-0.5 font-display text-2xl text-[var(--text-primary)]">
              Box Office Dashboard
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Inspect all published events, seat bookings by attendee, and registered users.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin?tab=events"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              All Events
            </Link>
            <Link
              to="/admin?tab=users"
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              All Users
            </Link>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-black"
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              Open Dashboard
            </Link>
          </div>
        </section>
      )}

      <EventFilters
        filters={filters}
        onChange={(next) => setFilters((prev) => ({ ...prev, ...next }))}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {data?.isPreviewFallback && (
        <Alert tone="info" title="Preview Catalog">
          Live API/database is currently offline — displaying 4 sample upcoming 2027 events for
          browsing and filter preview.
        </Alert>
      )}

      {isError && (
        <Alert tone="error" title="Could not load events">
          {error instanceof Error ? error.message : 'Please try refreshing the page.'}
        </Alert>
      )}

      {isLoading ? (
        <div
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Loading events"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={<CalendarX2 className="h-6 w-6" aria-hidden="true" />}
          title="No upcoming events match your filters"
          description="Try clearing a price ceiling, widening your date window, or resetting all search filters."
          action={
            <Button variant="secondary" onClick={() => setFilters(DEFAULT_FILTERS)}>
              Clear all filters
            </Button>
          }
        />
      ) : data ? (
        <>
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span className="font-mono-tabular">
              Showing {data.items.length} of {data.meta.total} upcoming event(s)
            </span>
            <span className="font-mono-tabular">
              Page {data.meta.page} of {data.meta.totalPages}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>

          {data.meta.totalPages > 1 && (
            <nav
              aria-label="Event pagination"
              className="flex items-center justify-center gap-3 pt-4"
            >
              <Button
                variant="secondary"
                size="sm"
                disabled={filters.page <= 1}
                onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                {filters.page} / {data.meta.totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={filters.page >= data.meta.totalPages}
                onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      ) : null}
    </div>
  );
}
