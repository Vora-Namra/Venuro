import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { BookingPanel } from '../src/features/bookings/BookingPanel';
import { AuthProvider } from '../src/features/auth/AuthContext';
import type { EventItem } from '../src/lib/types';

function createWrapper(initialRoute = '/') {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialRoute]}>
          <AuthProvider>{children}</AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };
}

const upcomingEvent: EventItem = {
  id: '11111111-1111-4111-8111-111111111111',
  eventCode: 'JAZZ-01',
  name: 'Midnight Brass Ensemble',
  description: 'Late evening acoustic concert.',
  venue: 'Symphony Hall',
  category: 'CONCERT',
  eventDate: '2030-12-25T20:00:00.000Z',
  ticketPrice: '19.99',
  totalSeats: 100,
  availableSeats: 12,
  status: 'ACTIVE',
  createdAt: '2026-12-12T00:00:00.000Z',
  updatedAt: '2026-12-12T00:00:00.000Z',
};

describe('Venuro Frontend Integration & Accessibility', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders upcoming events on Discovery page and passes axe accessibility checks', async () => {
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
      if (url.includes('/events')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [upcomingEvent],
            meta: { page: 1, limit: 9, total: 1, totalPages: 1 },
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const Wrapper = createWrapper('/');
    const { container } = render(<AppRoutes />, { wrapper: Wrapper });

    const headings = await screen.findAllByRole('heading', { name: 'Midnight Brass Ensemble' });
    expect(headings.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('JAZZ-01')).toBeInTheDocument();

    const axeResults = await axe.run(container);
    expect(axeResults.violations).toEqual([]);
  });

  it('computes exact ticket total without floating-point error and sends Idempotency-Key on booking', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'u1',
                name: 'Alex',
                email: 'alex@venuro.local',
                role: 'USER',
                createdAt: '2026-12-12T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/auth/csrf')) {
        return new Response(JSON.stringify({ success: true, data: { csrfToken: 'csrf-123' } }), {
          status: 200,
        });
      }
      if (url.includes('/book') && init?.method === 'POST') {
        const headers = new Headers(init.headers);
        expect(headers.get('Idempotency-Key')).toBeTruthy();
        expect(headers.get('X-CSRF-Token')).toBe('csrf-123');
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 'bk-1',
              bookingReference: 'VEN-20261212-ABC123',
              userId: 'u1',
              eventId: upcomingEvent.id,
              ticketCount: 3,
              unitPrice: '19.99',
              totalPrice: '59.97',
              status: 'CONFIRMED',
              bookedAt: '2026-12-12T12:00:00.000Z',
              cancelledAt: null,
              event: upcomingEvent,
            },
          }),
          { status: 201 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const Wrapper = createWrapper('/');
    render(<BookingPanel event={upcomingEvent} />, { wrapper: Wrapper });

    const incBtn = await screen.findByRole('button', { name: 'Increase tickets' });
    await user.click(incBtn);
    await user.click(incBtn);

    expect(screen.getByText('$59.97')).toBeInTheDocument();

    const bookBtn = await screen.findByRole('button', { name: /Book 3 Tickets/i });
    await user.click(bookBtn);

    expect(await screen.findByText('Booking Confirmed')).toBeInTheDocument();
    expect(screen.getByText('VEN-20261212-ABC123')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('disables booking controls for sold-out events', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            user: {
              id: 'u1',
              name: 'Alex',
              email: 'alex@venuro.local',
              role: 'USER',
              createdAt: '2026-12-12T00:00:00.000Z',
            },
          },
        }),
        { status: 200 },
      ),
    );

    const Wrapper = createWrapper('/');
    render(<BookingPanel event={{ ...upcomingEvent, availableSeats: 0 }} />, { wrapper: Wrapper });

    const soldOutBtn = await screen.findByRole('button', { name: 'Sold Out' });
    expect(soldOutBtn).toBeDisabled();
  });

  it('validates login form inputs and shows accessible error alerts', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'No' } }),
        {
          status: 401,
        },
      ),
    );

    const Wrapper = createWrapper('/login');
    render(<AppRoutes />, { wrapper: Wrapper });

    const submit = await screen.findByRole('button', { name: 'Sign in' });
    await user.click(submit);

    await waitFor(() => {
      expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });

    expect(screen.getByText('admin@venuro.local')).toBeInTheDocument();
    expect(screen.getByText('VenuroAdmin123!')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fill Organizer Credentials' }));
    expect(screen.getByLabelText('Email address')).toHaveValue('admin@venuro.local');
    expect(screen.getByLabelText('Password')).toHaveValue('VenuroAdmin123!');
  });

  it('allows cancelling an eligible booking from My Bookings with confirmation modal', async () => {
    const user = userEvent.setup();
    let cancelled = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'u1',
                name: 'Alex',
                email: 'alex@venuro.local',
                role: 'USER',
                createdAt: '2026-12-12T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/auth/csrf')) {
        return new Response(JSON.stringify({ success: true, data: { csrfToken: 'csrf-123' } }), {
          status: 200,
        });
      }
      if (url.includes('/bookings/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'bk-1',
                bookingReference: 'VEN-20261212-XYZ999',
                userId: 'u1',
                eventId: upcomingEvent.id,
                ticketCount: 2,
                unitPrice: '19.99',
                totalPrice: '39.98',
                status: cancelled ? 'CANCELLED' : 'CONFIRMED',
                bookedAt: '2026-12-12T12:00:00.000Z',
                cancelledAt: cancelled ? '2026-12-12T12:05:00.000Z' : null,
                canCancel: !cancelled,
                event: upcomingEvent,
              },
            ],
            meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/bookings/bk-1/cancel') && init?.method === 'POST') {
        cancelled = true;
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 'bk-1',
              bookingReference: 'VEN-20261212-XYZ999',
              ticketCount: 2,
              status: 'CANCELLED',
            },
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    const Wrapper = createWrapper('/bookings');
    render(<AppRoutes />, { wrapper: Wrapper });

    const cancelBtn = await screen.findByRole('button', { name: 'Cancel Booking' });
    await user.click(cancelBtn);

    const confirmBtn = await screen.findByRole('button', { name: 'Confirm Cancellation' });
    await user.click(confirmBtn);

    expect(
      await screen.findByText(/VEN-20261212-XYZ999 cancelled\. 2 ticket\(s\) returned/i),
    ).toBeInTheDocument();
  });

  it('displays 4 future sample events with preview notice when API/database is unavailable (503)', async () => {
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
      return new Response(
        JSON.stringify({ success: false, error: { code: 'DB_UNAVAILABLE', message: 'Offline' } }),
        { status: 503 },
      );
    });

    const Wrapper = createWrapper('/');
    render(<AppRoutes />, { wrapper: Wrapper });

    expect(await screen.findByText('Preview Catalog')).toBeInTheDocument();
    expect(screen.getAllByText('Midnight Brass & Strings Symphony').length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByText('Harbor Light Charity Benefit Concert')).toBeInTheDocument();
    expect(screen.getByText('Craft & Systems Engineering Forum')).toBeInTheDocument();
    expect(screen.getByText('The Glass Conservatory — Opening Night')).toBeInTheDocument();
  });
});
