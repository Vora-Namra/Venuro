import type { Clock } from '../../shared/clock';
import { BusinessRuleError, ConflictError, NotFoundError } from '../../shared/errors';
import type { PaginationMeta } from '../../shared/http';
import { assertEventExists, type EventRecord, type EventsRepository } from './events.repository';
import type {
  AddSeatsInput,
  CreateEventInput,
  EventSearchQuery,
  UpdateEventInput,
} from './events.schema';

export interface PaginatedEventsResponse {
  items: EventRecord[];
  meta: PaginationMeta;
}

function buildMeta(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export class EventsService {
  constructor(
    private readonly repo: EventsRepository,
    private readonly clock: Clock,
  ) {}

  async listUpcomingEvents(params: {
    page: number;
    limit: number;
    sortBy: 'eventDate' | 'ticketPrice' | 'name' | 'createdAt';
    sortOrder: 'asc' | 'desc';
  }): Promise<PaginatedEventsResponse> {
    const { items, total } = await this.repo.listUpcoming(
      this.clock.now(),
      params.page,
      params.limit,
      params.sortBy,
      params.sortOrder,
    );
    return { items, meta: buildMeta(params.page, params.limit, total) };
  }

  async searchUpcomingEvents(query: EventSearchQuery): Promise<PaginatedEventsResponse> {
    const { items, total } = await this.repo.searchUpcoming(this.clock.now(), query);
    return { items, meta: buildMeta(query.page, query.limit, total) };
  }

  async listAdminEvents(page: number, limit: number): Promise<PaginatedEventsResponse> {
    const { items, total } = await this.repo.listAdminAll(page, limit);
    return { items, meta: buildMeta(page, limit, total) };
  }

  async getEventById(id: string): Promise<EventRecord> {
    const event = await this.repo.findById(id);
    return assertEventExists(event);
  }

  async createEvent(input: CreateEventInput): Promise<EventRecord> {
    if (input.eventDate.getTime() <= this.clock.now().getTime()) {
      throw new BusinessRuleError(
        'INVALID_EVENT_DATE',
        'Event date and time must be in the future.',
      );
    }

    const existing = await this.repo.findByCode(input.eventCode);
    if (existing) {
      throw new ConflictError(
        'DUPLICATE_EVENT_CODE',
        `Event code "${input.eventCode}" is already in use.`,
      );
    }

    return this.repo.create(input);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventRecord> {
    const existing = assertEventExists(await this.repo.findById(id));

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const codeMatch = await this.repo.findByCode(input.eventCode);
      if (codeMatch && codeMatch.id !== id) {
        throw new ConflictError(
          'DUPLICATE_EVENT_CODE',
          `Event code "${input.eventCode}" is already in use.`,
        );
      }
    }

    if (input.eventDate && input.eventDate.getTime() <= this.clock.now().getTime()) {
      throw new BusinessRuleError(
        'INVALID_EVENT_DATE',
        'Event date and time must be in the future.',
      );
    }

    let availableSeats: number | undefined;
    if (input.totalSeats !== undefined) {
      const confirmedTickets = await this.repo.countConfirmedTicketsForEvent(id);
      if (input.totalSeats < confirmedTickets) {
        throw new ConflictError(
          'SEATS_BELOW_CONFIRMED',
          `Total seats cannot be reduced below ${confirmedTickets} already confirmed ticket(s).`,
        );
      }
      availableSeats = input.totalSeats - confirmedTickets;
    }

    return this.repo.update(id, {
      ...input,
      ...(availableSeats !== undefined ? { availableSeats } : {}),
    });
  }

  async addSeats(id: string, input: AddSeatsInput): Promise<EventRecord> {
    const existing = assertEventExists(await this.repo.findById(id));
    if (existing.status !== 'ACTIVE') {
      throw new ConflictError('EVENT_ARCHIVED', 'Cannot add seats to an archived event.');
    }

    const updated = await this.repo.addSeatsAtomic(id, input.seats);
    if (!updated) {
      throw new NotFoundError('EVENT_NOT_FOUND', 'Event not found.');
    }
    return updated;
  }

  async deleteOrArchiveEvent(id: string): Promise<{ id: string; action: 'ARCHIVED' | 'DELETED' }> {
    const existing = assertEventExists(await this.repo.findById(id));
    const bookingsCount = await this.repo.countBookingsForEvent(existing.id);

    if (bookingsCount > 0) {
      await this.repo.archiveEvent(existing.id);
      return { id: existing.id, action: 'ARCHIVED' };
    }

    await this.repo.deleteEvent(existing.id);
    return { id: existing.id, action: 'DELETED' };
  }
}
