export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Venuro Event Ticket Booking API',
    version: '1.0.0',
    description:
      'Production-conscious REST API for event discovery, transactional ticket booking with PostgreSQL row locking & idempotency, and atomic cancellations.',
  },
  servers: [{ url: '/api', description: 'API Base Path' }],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'auth_token',
      },
      csrfHeader: {
        type: 'apiKey',
        in: 'header',
        name: 'X-CSRF-Token',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        required: ['success', 'error'],
        properties: {
          success: { type: 'boolean', enum: [false] },
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'object' },
              correlationId: { type: 'string' },
            },
          },
        },
      },
      Event: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          eventCode: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          venue: { type: 'string' },
          category: {
            type: 'string',
            enum: ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'WORKSHOP', 'FESTIVAL', 'OTHER'],
          },
          eventDate: { type: 'string', format: 'date-time' },
          ticketPrice: { type: 'string', example: '149.50' },
          totalSeats: { type: 'integer' },
          availableSeats: { type: 'integer' },
          status: { type: 'string', enum: ['ACTIVE', 'ARCHIVED'] },
        },
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          bookingReference: { type: 'string', example: 'VEN-20261220-A1B2C3' },
          userId: { type: 'string', format: 'uuid' },
          eventId: { type: 'string', format: 'uuid' },
          ticketCount: { type: 'integer', minimum: 1 },
          unitPrice: { type: 'string' },
          totalPrice: { type: 'string' },
          status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] },
          bookedAt: { type: 'string', format: 'date-time' },
          cancelledAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: { summary: 'Liveness probe', responses: { '200': { description: 'Service alive' } } },
    },
    '/api/ready': {
      get: {
        summary: 'Readiness probe (PostgreSQL connectivity)',
        responses: { '200': { description: 'Ready' }, '503': { description: 'DB unavailable' } },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Register new USER account',
        responses: {
          '201': { description: 'Registered and session cookie issued' },
          '409': { description: 'Email already registered' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Authenticate and issue HttpOnly JWT + CSRF cookies',
        responses: {
          '200': { description: 'Authenticated' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        summary: 'Fetch current authenticated user profile',
        security: [{ cookieAuth: [] }],
        responses: {
          '200': { description: 'Current user' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        summary: 'Clear session cookies',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        responses: { '200': { description: 'Logged out' } },
      },
    },
    '/api/events': {
      get: {
        summary: 'List upcoming active events (paginated & sorted)',
        responses: { '200': { description: 'Event list' } },
      },
      post: {
        summary: 'Create event (Admin only)',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        responses: {
          '201': { description: 'Created' },
          '403': { description: 'Forbidden' },
          '409': { description: 'Duplicate event code' },
        },
      },
    },
    '/api/events/search': {
      get: {
        summary: 'Search upcoming events by name, venue, category, date range, and price range',
        responses: { '200': { description: 'Filtered events' } },
      },
    },
    '/api/events/{id}': {
      get: {
        summary: 'Get event details',
        responses: { '200': { description: 'Event details' }, '404': { description: 'Not found' } },
      },
      put: {
        summary: 'Update event (Admin only)',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        responses: {
          '200': { description: 'Updated' },
          '403': { description: 'Forbidden' },
          '409': { description: 'Conflict' },
        },
      },
      delete: {
        summary: 'Delete or archive event (Admin only)',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        responses: {
          '200': { description: 'Archived or deleted' },
          '403': { description: 'Forbidden' },
        },
      },
    },
    '/api/events/{id}/add-seats': {
      post: {
        summary: 'Atomically add seats to event (Admin only)',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        responses: { '200': { description: 'Seats added' }, '403': { description: 'Forbidden' } },
      },
    },
    '/api/events/{id}/bookings': {
      get: {
        summary: 'List event seat totals and attendee bookings (Admin only)',
        security: [{ cookieAuth: [] }],
        responses: {
          '200': { description: 'Event bookings report' },
          '403': { description: 'Forbidden' },
        },
      },
    },
    '/api/admin/users': {
      get: {
        summary: 'List all registered users with booking counts (Admin only)',
        security: [{ cookieAuth: [] }],
        responses: {
          '200': { description: 'Users summary list' },
          '403': { description: 'Forbidden' },
        },
      },
    },
    '/api/events/{id}/book': {
      post: {
        summary: 'Atomically book tickets (supports Idempotency-Key)',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        parameters: [
          {
            name: 'Idempotency-Key',
            in: 'header',
            required: false,
            schema: { type: 'string', maxLength: 128 },
          },
        ],
        responses: {
          '201': { description: 'Booking confirmed' },
          '200': { description: 'Idempotent replay' },
          '400': { description: 'Past event or invalid quantity' },
          '409': { description: 'Insufficient seats or idempotency conflict' },
        },
      },
    },
    '/api/bookings/me': {
      get: {
        summary: 'Get authenticated user booking history',
        security: [{ cookieAuth: [] }],
        responses: {
          '200': { description: 'Bookings list' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/api/bookings/{id}/cancel': {
      post: {
        summary: 'Atomically cancel confirmed booking before event start',
        security: [{ cookieAuth: [], csrfHeader: [] }],
        responses: {
          '200': { description: 'Booking cancelled and seats restored' },
          '403': { description: 'Not booking owner' },
          '409': { description: 'Already cancelled' },
        },
      },
    },
  },
} as const;
