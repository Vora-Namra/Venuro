import type { Request, Response } from 'express';
import { z } from 'zod';
import { parseUuidParam, sendSuccess } from '../../shared/http';
import type { AdminService } from './admin.service';

const adminUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  listUsers = async (req: Request, res: Response): Promise<void> => {
    const { page, limit } = adminUsersQuerySchema.parse(req.query);
    const result = await this.adminService.listUsers(page, limit);
    sendSuccess(res, 200, result.items, result.meta);
  };

  getEventBookings = async (req: Request, res: Response): Promise<void> => {
    const eventId = parseUuidParam(req.params.id, 'event');
    const report = await this.adminService.getEventBookings(eventId);
    sendSuccess(res, 200, report);
  };
}
