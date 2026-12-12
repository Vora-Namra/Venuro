import { describe, expect, it } from 'vitest';
import { FixedClock, SystemClock } from '../../src/shared/clock';

describe('Clock abstraction', () => {
  it('FixedClock returns a defensive copy of the configured UTC timestamp', () => {
    const base = new Date('2026-12-20T18:00:00.000Z');
    const clock = new FixedClock(base);

    const read1 = clock.now();
    read1.setUTCFullYear(2030);

    expect(clock.now().toISOString()).toBe('2026-12-20T18:00:00.000Z');
  });

  it('FixedClock supports advancing time deterministically', () => {
    const clock = new FixedClock(new Date('2026-12-20T18:00:00.000Z'));
    clock.advanceByMs(60_000);
    expect(clock.now().toISOString()).toBe('2026-12-20T18:01:00.000Z');
  });

  it('SystemClock returns current Date instance', () => {
    const clock = new SystemClock();
    const before = Date.now();
    const now = clock.now().getTime();
    const after = Date.now();
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(after);
  });
});
