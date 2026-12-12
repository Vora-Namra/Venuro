import { useState } from 'react';
import { CalendarPlus, Pencil, PlusCircle, Trash2 } from 'lucide-react';
import { Badge } from '../design-system/Badge';
import { Button } from '../design-system/Button';
import { Alert, EmptyState, Skeleton } from '../design-system/Feedback';
import { AddSeatsModal } from '../features/admin/AddSeatsModal';
import { DeleteConfirmModal } from '../features/admin/DeleteConfirmModal';
import { EventFormModal } from '../features/admin/EventFormModal';
import { useAdminEvents } from '../features/events/eventQueries';
import { CATEGORY_LABELS, formatCurrency, formatEventDate } from '../lib/format';
import type { EventItem } from '../lib/types';

export function AdminEventsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error } = useAdminEvents(page);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deleteEvent, setDeleteEvent] = useState<EventItem | null>(null);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Administration
          </p>
          <h1 className="mt-1 font-display text-4xl text-[var(--text-primary)]">
            Box Office Console
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Publish events, adjust ticket capacity atomically, and archive past or booked events.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          New Event
        </Button>
      </div>

      {isError && (
        <Alert tone="error">
          {error instanceof Error ? error.message : 'Unable to load admin event catalog.'}
        </Alert>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : data && data.items.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="h-6 w-6" aria-hidden="true" />}
          title="No events published yet"
          description="Create your first event to open ticket reservations."
          action={
            <Button
              onClick={() => {
                setEditingEvent(null);
                setFormOpen(true);
              }}
            >
              Publish First Event
            </Button>
          }
        />
      ) : data ? (
        <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Inventory</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {data.items.map((evt) => (
                <tr key={evt.id} className="hover:bg-[var(--bg-canvas)]/50">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-[var(--text-primary)]">{evt.name}</p>
                    <p className="font-mono-tabular text-xs text-[var(--text-muted)]">
                      {evt.eventCode} · {CATEGORY_LABELS[evt.category]} · {evt.venue}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                    {formatEventDate(evt.eventDate)}
                  </td>
                  <td className="px-4 py-3.5 font-mono-tabular font-medium">
                    {formatCurrency(evt.ticketPrice)}
                  </td>
                  <td className="px-4 py-3.5 font-mono-tabular text-xs">
                    {evt.availableSeats} / {evt.totalSeats}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge tone={evt.status === 'ACTIVE' ? 'confirmed' : 'warning'}>
                      {evt.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={evt.status === 'ARCHIVED'}
                        onClick={() => setSeatsEvent(evt)}
                      >
                        <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Seats
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingEvent(evt);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={evt.status === 'ARCHIVED'}
                        onClick={() => setDeleteEvent(evt)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-3 text-xs">
              <span>
                Page {data.meta.page} of {data.meta.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= data.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      <EventFormModal
        open={formOpen}
        editingEvent={editingEvent}
        onClose={() => {
          setFormOpen(false);
          setEditingEvent(null);
        }}
      />

      <AddSeatsModal event={seatsEvent} onClose={() => setSeatsEvent(null)} />

      <DeleteConfirmModal event={deleteEvent} onClose={() => setDeleteEvent(null)} />
    </div>
  );
}
