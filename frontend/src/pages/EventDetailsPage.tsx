import { ArrowLeft, Calendar, MapPin, Tag } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge } from '../design-system/Badge';
import { Alert, Skeleton } from '../design-system/Feedback';
import { BookingPanel } from '../features/bookings/BookingPanel';
import { useEventDetail } from '../features/events/eventQueries';
import { CATEGORY_LABELS, CATEGORY_PLATE_STYLES, formatEventDate } from '../lib/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, error } = useEventDetail(id);
  const event = data?.event;
  const isPreviewFallback = data?.isPreviewFallback ?? false;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !event) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-12 sm:px-6">
        <Alert tone="error" title="Event unavailable">
          {error instanceof Error ? error.message : 'We could not find this event.'}
        </Alert>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium underline">
          <ArrowLeft className="h-4 w-4" />
          Back to upcoming events
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        All Upcoming Events
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className={`rounded-lg p-8 ${CATEGORY_PLATE_STYLES[event.category]}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tabular text-xs uppercase tracking-widest opacity-80">
                {event.eventCode}
              </span>
              <span className="rounded-sm border border-white/25 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider">
                {CATEGORY_LABELS[event.category]}
              </span>
            </div>
            <h1 className="mt-5 font-display text-4xl leading-tight sm:text-5xl">{event.name}</h1>
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Date &amp; Time
                </p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                  {formatEventDate(event.eventDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Venue
                </p>
                <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                  {event.venue}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:col-span-2">
              <Tag className="mt-0.5 h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Status:
                </span>
                <Badge tone={event.status === 'ACTIVE' ? 'confirmed' : 'warning'}>
                  {event.status}
                </Badge>
              </div>
            </div>
          </div>

          <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">About this event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)]">
              {event.description}
            </p>
          </section>
        </div>

        <div className="lg:col-span-5">
          <BookingPanel event={event} isPreviewFallback={isPreviewFallback} />
        </div>
      </div>
    </div>
  );
}
