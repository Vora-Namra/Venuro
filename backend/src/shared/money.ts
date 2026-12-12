/**
 * Exact monetary value object backed by integer minor units (cents/paise).
 * Eliminates IEEE-754 floating-point drift in financial calculations.
 */
export class Money {
  private constructor(public readonly minorUnits: bigint) {
    if (minorUnits < 0n) {
      throw new Error('Money cannot be negative');
    }
  }

  static fromMinorUnits(minorUnits: bigint): Money {
    return new Money(minorUnits);
  }

  static fromDecimal(value: string | number): Money {
    const normalized = typeof value === 'number' ? Money.numberToString(value) : value.trim();
    const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
    if (!match) {
      throw new Error(`Invalid monetary amount: "${String(value)}"`);
    }

    const wholePart = BigInt(match[1] ?? '0');
    const fracPart = BigInt((match[2] ?? '').padEnd(2, '0'));
    return new Money(wholePart * 100n + fracPart);
  }

  private static numberToString(value: number): string {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Invalid monetary amount: "${String(value)}"`);
    }
    const fixed = value.toFixed(2);
    if (Math.abs(value - Number(fixed)) > 1e-9) {
      throw new Error(`Monetary amount exceeds 2 decimal places: "${String(value)}"`);
    }
    return fixed;
  }

  multiply(quantity: number): Money {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error(`Ticket multiplier must be a positive integer, received: ${quantity}`);
    }
    return new Money(this.minorUnits * BigInt(quantity));
  }

  toDecimalString(): string {
    const whole = this.minorUnits / 100n;
    const cents = this.minorUnits % 100n;
    return `${whole.toString()}.${cents.toString().padStart(2, '0')}`;
  }
}
