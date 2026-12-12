export type Role = 'USER' | 'ADMIN';

export type EventCategory =
  'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'WORKSHOP' | 'FESTIVAL' | 'OTHER';

export const EVENT_CATEGORIES: EventCategory[] = [
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
  'WORKSHOP',
  'FESTIVAL',
  'OTHER',
];

export type EventStatus = 'ACTIVE' | 'ARCHIVED';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  eventDate: string;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface BookingItem {
  id: string;
  bookingReference: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  replayed?: boolean;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    eventDate: string;
    status: EventStatus;
  };
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  confirmedBookingsCount: number;
  totalTicketsBooked: number;
}

export interface AdminEventBookingAttendee {
  id: string;
  bookingReference: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

export interface AdminEventBookingsReport {
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    eventDate: string;
    status: EventStatus;
    totalSeats: number;
    availableSeats: number;
    bookedSeats: number;
  };
  bookings: AdminEventBookingAttendee[];
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    correlationId?: string;
  };
}
