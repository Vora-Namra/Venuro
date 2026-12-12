import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../design-system/Button';
import { Alert } from '../../design-system/Feedback';
import { Input } from '../../design-system/Input';
import { Modal } from '../../design-system/Modal';
import { ApiClientError } from '../../lib/apiClient';
import type { EventItem } from '../../lib/types';
import { useAddSeats } from '../events/eventQueries';

const addSeatsSchema = z.object({
  seats: z.coerce.number().int('Must be a whole number').min(1, 'Add at least 1 seat').max(100_000),
});

export function AddSeatsModal({
  event,
  onClose,
}: {
  event: EventItem | null;
  onClose: () => void;
}) {
  const addSeatsMutation = useAddSeats(event?.id ?? '');
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ seats: number }>({
    resolver: zodResolver(addSeatsSchema),
    defaultValues: { seats: 25 },
  });

  const onSubmit = async (values: { seats: number }) => {
    try {
      await addSeatsMutation.mutateAsync(values.seats);
      reset({ seats: 25 });
      onClose();
    } catch {
      // Displayed below
    }
  };

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title="Add Seats"
      description={
        event
          ? `Increase capacity for ${event.name} (currently ${event.availableSeats} / ${event.totalSeats} available).`
          : undefined
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {addSeatsMutation.isError && (
          <Alert tone="error">
            {addSeatsMutation.error instanceof ApiClientError
              ? addSeatsMutation.error.message
              : 'Failed to add seats.'}
          </Alert>
        )}

        <Input
          label="Additional Seats"
          type="number"
          min={1}
          step={1}
          error={errors.seats?.message}
          {...register('seats')}
        />

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={addSeatsMutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={addSeatsMutation.isPending}>
            Add Seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
