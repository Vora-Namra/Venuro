import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '../../design-system/Button';
import { Alert } from '../../design-system/Feedback';
import { Input, Select, Textarea } from '../../design-system/Input';
import { Modal } from '../../design-system/Modal';
import { ApiClientError } from '../../lib/apiClient';
import { CATEGORY_LABELS } from '../../lib/format';
import { EVENT_CATEGORIES, type EventCategory, type EventItem } from '../../lib/types';
import { useCreateEvent, useUpdateEvent } from '../events/eventQueries';

const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code is required')
    .max(50)
    .regex(/^[A-Za-z0-9_-]+$/, 'Only letters, numbers, hyphens, and underscores'),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(200),
  description: z.string().trim().min(1, 'Description is required').max(5000),
  venue: z.string().trim().min(2, 'Venue is required').max(200),
  category: z.enum(EVENT_CATEGORIES as [EventCategory, ...EventCategory[]]),
  eventDateLocal: z.string().min(1, 'Event date and time is required'),
  ticketPrice: z
    .string()
    .trim()
    .regex(/^\d+(?:\.\d{1,2})?$/, 'Enter a valid non-negative price (e.g. 49.50)'),
  totalSeats: z.coerce.number().int('Must be a whole number').min(1, 'Minimum 1 seat'),
});

type EventFormValues = z.infer<typeof eventFormSchema>;

function toLocalDatetimeInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventFormModal({
  open,
  editingEvent,
  onClose,
}: {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
}) {
  const createMutation = useCreateEvent();
  const updateMutation = useUpdateEvent(editingEvent?.id ?? '');
  const activeMutation = editingEvent ? updateMutation : createMutation;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      eventCode: '',
      name: '',
      description: '',
      venue: '',
      category: 'CONCERT',
      eventDateLocal: '',
      ticketPrice: '50.00',
      totalSeats: 100,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingEvent) {
      reset({
        eventCode: editingEvent.eventCode,
        name: editingEvent.name,
        description: editingEvent.description,
        venue: editingEvent.venue,
        category: editingEvent.category,
        eventDateLocal: toLocalDatetimeInput(editingEvent.eventDate),
        ticketPrice: editingEvent.ticketPrice,
        totalSeats: editingEvent.totalSeats,
      });
    } else {
      reset({
        eventCode: '',
        name: '',
        description: '',
        venue: '',
        category: 'CONCERT',
        eventDateLocal: '',
        ticketPrice: '50.00',
        totalSeats: 100,
      });
    }
  }, [open, editingEvent, reset]);

  const onSubmit = async (values: EventFormValues) => {
    const payload = {
      eventCode: values.eventCode.toUpperCase(),
      name: values.name,
      description: values.description,
      venue: values.venue,
      category: values.category,
      eventDate: new Date(values.eventDateLocal).toISOString(),
      ticketPrice: values.ticketPrice,
      totalSeats: values.totalSeats,
    };

    try {
      if (editingEvent) {
        await updateMutation.mutateAsync(payload);
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch {
      // Displayed via activeMutation.error
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEvent ? 'Edit Event' : 'Publish New Event'}
      description="All event dates are stored in UTC and displayed in each visitor's local timezone."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {activeMutation.isError && (
          <Alert tone="error">
            {activeMutation.error instanceof ApiClientError
              ? activeMutation.error.message
              : 'Could not save event.'}
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Event Code"
            placeholder="VEN-2026-01"
            error={errors.eventCode?.message}
            {...register('eventCode')}
          />
          <Select
            label="Category"
            error={errors.category?.message}
            {...register('category')}
          >
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </Select>
        </div>

        <Input
          label="Event Name"
          placeholder="Midnight Jazz Ensemble"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Venue"
          placeholder="Symphony Hall"
          error={errors.venue?.message}
          {...register('venue')}
        />

        <Textarea
          label="Description"
          placeholder="Program highlights, doors open time, and seating notes..."
          error={errors.description?.message}
          {...register('description')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Date & Time"
            type="datetime-local"
            error={errors.eventDateLocal?.message}
            {...register('eventDateLocal')}
          />
          <Input
            label="Price ($)"
            placeholder="75.00"
            error={errors.ticketPrice?.message}
            {...register('ticketPrice')}
          />
          <Input
            label="Total Seats"
            type="number"
            min={1}
            step={1}
            error={errors.totalSeats?.message}
            {...register('totalSeats')}
          />
        </div>

        <div className="flex justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
          <Button variant="secondary" onClick={onClose} disabled={activeMutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" isLoading={activeMutation.isPending}>
            {editingEvent ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
