export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}

/**
 * Deterministic UTC clock for testing time-sensitive event boundaries.
 */
export class FixedClock implements Clock {
  private currentMs: number;

  constructor(initial: Date) {
    this.currentMs = initial.getTime();
  }

  now(): Date {
    return new Date(this.currentMs);
  }

  setNow(next: Date): void {
    this.currentMs = next.getTime();
  }

  advanceByMs(ms: number): void {
    this.currentMs += ms;
  }
}
