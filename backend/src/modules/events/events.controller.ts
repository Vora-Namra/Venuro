import type { Request, Response } from 'express';
import { z } from 'zod';
import { ValidationError } from '../../shared/errors';
import { sendSuccess } from '../../shared/http';
import type { EventsService } from './events.service';
import type {
  AddSeatsInput,
  CreateEventInput,
  EventSearchQuery,
  UpdateEventInput,
} from './events.schema';
import { paginationQuerySchema } from './events.schema';

const uuidParamSchema = z.string().uuid('Invalid event ID format.');

function parseEventId(rawId: string | undefined): string {
  const result = uuidParamSchema.safeParse(rawId);
  if (!result.success) {
    throw new ValidationError('Invalid event ID format.');
  }
  return result.data;
}

export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const query = paginationQuerySchema.parse(req.query);
    const result = await this.eventsService.listUpcomingEvents(query);
    sendSuccess(res, 200, result.items, result.meta);
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const query = req.query as unknown as EventSearchQuery;
    const result = await this.eventsService.searchUpcomingEvents(query);
    sendSuccess(res, 200, result.items, result.meta);
  };

  listAdmin = async (req: Request, res: Response): Promise<void> => {
    const query = paginationQuerySchema.parse(req.query);
    const result = await this.eventsService.listAdminEvents(query.page, query.limit);
    sendSuccess(res, 200, result.items, result.meta);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const id = parseEventId(req.params.id);
    const event = await this.eventsService.getEventById(id);
    sendSuccess(res, 200, event);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const input = req.body as CreateEventInput;
    const created = await this.eventsService.createEvent(input);
    sendSuccess(res, 201, created);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id = parseEventId(req.params.id);
    const input = req.body as UpdateEventInput;
    const updated = await this.eventsService.updateEvent(id, input);
    sendSuccess(res, 200, updated);
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const id = parseEventId(req.params.id);
    const input = req.body as AddSeatsInput;
    const updated = await this.eventsService.addSeats(id, input);
    sendSuccess(res, 200, updated);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const id = parseEventId(req.params.id);
    const outcome = await this.eventsService.deleteOrArchiveEvent(id);
    sendSuccess(res, 200, outcome);
  };
}
