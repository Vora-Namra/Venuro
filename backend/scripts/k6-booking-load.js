import http from 'k6/http';
import { check } from 'k6';

export const options = {
  scenarios: {
    concurrent_bookings: {
      executor: 'shared-iterations',
      vus: 20,
      iterations: 20,
      maxDuration: '30s',
    },
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:4000/api';
const EVENT_ID = __ENV.EVENT_ID || '';
const COOKIE = __ENV.AUTH_COOKIE || '';
const CSRF = __ENV.CSRF_TOKEN || '';

export default function () {
  const res = http.post(
    `${BASE_URL}/events/${EVENT_ID}/book`,
    JSON.stringify({ tickets: 1 }),
    {
      headers: {
        'Content-Type': 'application/json',
        Cookie: COOKIE,
        'X-CSRF-Token': CSRF,
        'Idempotency-Key': `k6-${__VU}-${__ITER}`,
      },
    },
  );

  check(res, {
    'status is 201 or 409 (never 500)': (r) => r.status === 201 || r.status === 409,
  });
}
