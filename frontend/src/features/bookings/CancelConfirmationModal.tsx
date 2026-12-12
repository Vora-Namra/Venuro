import { Button } from '../../design-system/Button';
import { Alert } from '../../design-system/Feedback';
import { Modal } from '../../design-system/Modal';
import { formatCurrency } from '../../lib/format';
import type { BookingItem } from '../../lib/types';

export function CancelConfirmationModal({
  booking,
  isPending,
  errorMessage,
  onConfirm,
  onClose,
}: {
  booking: BookingItem | null;
  isPending: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title="Cancel booking?"
      description="Cancelling returns your seats immediately and cannot be undone."
    >
      {booking && (
        <div className="space-y-4">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-sm">
            <p className="font-semibold text-[var(--text-primary)]">{booking.event.name}</p>
            <p className="mt-1 font-mono-tabular text-xs text-[var(--text-secondary)]">
              Ref: {booking.bookingReference} · {booking.ticketCount} ticket(s) ·{' '}
              {formatCurrency(booking.totalPrice)}
            </p>
          </div>

          {errorMessage && <Alert tone="error">{errorMessage}</Alert>}

          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={onClose} disabled={isPending}>
              Keep Tickets
            </Button>
            <Button variant="danger" isLoading={isPending} onClick={onConfirm}>
              Confirm Cancellation
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
