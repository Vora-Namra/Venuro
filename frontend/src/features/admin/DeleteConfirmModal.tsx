import { Button } from '../../design-system/Button';
import { Alert } from '../../design-system/Feedback';
import { Modal } from '../../design-system/Modal';
import { ApiClientError } from '../../lib/apiClient';
import type { EventItem } from '../../lib/types';
import { useDeleteEvent } from '../events/eventQueries';

export function DeleteConfirmModal({
  event,
  onClose,
}: {
  event: EventItem | null;
  onClose: () => void;
}) {
  const deleteMutation = useDeleteEvent();

  const handleConfirm = async () => {
    if (!event) return;
    try {
      await deleteMutation.mutateAsync(event.id);
      onClose();
    } catch {
      // Displayed below
    }
  };

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title="Remove or Archive Event?"
      description="Events with existing bookings are safely archived to preserve attendee history; unused events are permanently removed."
    >
      {event && (
        <div className="space-y-4">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-sm">
            <p className="font-semibold text-[var(--text-primary)]">{event.name}</p>
            <p className="mt-1 font-mono-tabular text-xs text-[var(--text-secondary)]">
              {event.eventCode} · {event.availableSeats}/{event.totalSeats} seats available
            </p>
          </div>

          {deleteMutation.isError && (
            <Alert tone="error">
              {deleteMutation.error instanceof ApiClientError
                ? deleteMutation.error.message
                : 'Failed to remove event.'}
            </Alert>
          )}

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose} disabled={deleteMutation.isPending}>
              Keep Event
            </Button>
            <Button variant="danger" isLoading={deleteMutation.isPending} onClick={handleConfirm}>
              Confirm Removal
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
