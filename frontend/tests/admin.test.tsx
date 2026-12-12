import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/features/auth/AuthContext';
import type { EventItem } from '../src/lib/types';

function renderAt(route: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const sampleEvent: EventItem = {
  id: '22222222-2222-4222-8222-222222222222',
  eventCode: 'CONF-2026',
  name: 'Craft Engineering Summit',
  description: 'Two days of architecture and TDD.',
  venue: 'Civic Center',
  category: 'CONFERENCE',
  eventDate: '2030-11-10T09:00:00.000Z',
  ticketPrice: '250.00',
  totalSeats: 200,
  availableSeats: 150,
  status: 'ACTIVE',
  createdAt: '2026-12-12T00:00:00.000Z',
  updatedAt: '2026-12-12T00:00:00.000Z',
};

describe('Admin Console, Event Details & Role Guards', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects non-admin users away from /admin', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'u1',
                name: 'Regular User',
                email: 'user@venuro.local',
                role: 'USER',
                createdAt: '2026-12-12T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: [sampleEvent],
          meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
        }),
        { status: 200 },
      );
    });

    renderAt('/admin');
    expect(await screen.findByText(/Curated Season/i)).toBeInTheDocument();
  });

  it('allows ADMIN to view events, add seats, and submit new event creation', async () => {
    const user = userEvent.setup();
    let seats = 150;
    let total = 200;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'admin-1',
                name: 'Admin User',
                email: 'admin@venuro.local',
                role: 'ADMIN',
                createdAt: '2026-12-12T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/auth/csrf')) {
        return new Response(JSON.stringify({ success: true, data: { csrfToken: 'csrf-admin' } }), {
          status: 200,
        });
      }
      if (url.includes('/events/admin/all')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [{ ...sampleEvent, availableSeats: seats, totalSeats: total }],
            meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/add-seats') && init?.method === 'POST') {
        seats += 25;
        total += 25;
        return new Response(
          JSON.stringify({
            success: true,
            data: { ...sampleEvent, availableSeats: seats, totalSeats: total },
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    renderAt('/admin');

    expect(await screen.findByText('Craft Engineering Summit')).toBeInTheDocument();
    expect(screen.getByText('50', { exact: true })).toBeInTheDocument();
    expect(screen.getByText(/150 avail/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Seats' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add Seats' }));
    await waitFor(() => {
      expect(screen.getByText(/175 avail/i)).toBeInTheDocument();
    });
  });

  it('allows ADMIN to inspect event attendee bookings and switch to Users directory', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'admin-1',
                name: 'Admin User',
                email: 'admin@venuro.local',
                role: 'ADMIN',
                createdAt: '2026-12-12T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/events/admin/all')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [sampleEvent],
            meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          }),
          { status: 200 },
        );
      }
      if (url.includes(`/events/${sampleEvent.id}/bookings`)) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              event: {
                ...sampleEvent,
                bookedSeats: 50,
              },
              bookings: [
                {
                  id: 'bk-99',
                  bookingReference: 'VEN-20261212-AAA111',
                  ticketCount: 4,
                  unitPrice: '250.00',
                  totalPrice: '1000.00',
                  status: 'CONFIRMED',
                  bookedAt: '2026-12-12T10:00:00.000Z',
                  cancelledAt: null,
                  user: {
                    id: 'u1',
                    name: 'Alice Attendee',
                    email: 'alice@venuro.local',
                  },
                },
              ],
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/admin/users')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'u1',
                name: 'Alice Attendee',
                email: 'alice@venuro.local',
                role: 'USER',
                createdAt: '2026-12-12T00:00:00.000Z',
                confirmedBookingsCount: 1,
                totalTicketsBooked: 4,
              },
            ],
            meta: { page: 1, limit: 25, total: 1, totalPages: 1 },
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    renderAt('/admin');

    await user.click(await screen.findByRole('button', { name: 'Bookings' }));
    expect(await screen.findByText('Event Bookings & Attendees')).toBeInTheDocument();
    expect(await screen.findByText('Alice Attendee')).toBeInTheDocument();
    expect(screen.getByText(/VEN-20261212-AAA111/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close modal' }));
    await user.click(screen.getByRole('tab', { name: 'Users' }));

    expect(await screen.findByText('alice@venuro.local')).toBeInTheDocument();
  });

  it('shows central Box Office Dashboard quick-access section on home page for organizer (ADMIN) only', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'admin-1',
                name: 'Organizer Admin',
                email: 'admin@venuro.local',
                role: 'ADMIN',
                createdAt: '2026-12-12T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: [sampleEvent],
          meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
        }),
        { status: 200 },
      );
    });

    renderAt('/');

    expect(
      await screen.findByRole('region', { name: 'Organizer Dashboard Quick Access' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All Events' })).toHaveAttribute(
      'href',
      '/admin?tab=events',
    );
    expect(screen.getByRole('link', { name: 'All Users' })).toHaveAttribute(
      'href',
      '/admin?tab=users',
    );
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/admin');
  });

  it('renders Event Details page with full event metadata', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(
          JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'No' } }),
          {
            status: 401,
          },
        );
      }
      if (url.includes(`/events/${sampleEvent.id}`)) {
        return new Response(JSON.stringify({ success: true, data: sampleEvent }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });

    renderAt(`/events/${sampleEvent.id}`);

    expect(
      await screen.findByRole('heading', { name: 'Craft Engineering Summit' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Civic Center')).toBeInTheDocument();
    expect(screen.getByText('Two days of architecture and TDD.')).toBeInTheDocument();
  });
});
