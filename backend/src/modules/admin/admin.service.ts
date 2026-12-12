import type { PaginationMeta } from '../../shared/http';
import type {
  AdminEventBookingsReport,
  AdminRepository,
  AdminUserSummary,
} from './admin.repository';

export class AdminService {
  constructor(private readonly repo: AdminRepository) {}

  async listUsers(
    page: number,
    limit: number,
  ): Promise<{ items: AdminUserSummary[]; meta: PaginationMeta }> {
    const { items, total } = await this.repo.listUsers(page, limit);
    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getEventBookings(eventId: string): Promise<AdminEventBookingsReport> {
    return this.repo.getEventBookings(eventId);
  }
}
