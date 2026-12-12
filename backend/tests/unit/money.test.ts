import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { Money } from '../../src/shared/money';

describe('Money value object', () => {
  it('parses decimal strings and numbers into exact minor units without float error', () => {
    const price = Money.fromDecimal('19.99');
    expect(price.toDecimalString()).toBe('19.99');
    expect(price.minorUnits).toBe(1999n);

    const multiplied = price.multiply(3);
    // Floating point 19.99 * 3 would be 59.97000000000001
    expect(multiplied.toDecimalString()).toBe('59.97');
  });

  it('handles integer strings, single decimal places, and zero', () => {
    expect(Money.fromDecimal('500').toDecimalString()).toBe('500.00');
    expect(Money.fromDecimal('49.5').toDecimalString()).toBe('49.50');
    expect(Money.fromDecimal('0').toDecimalString()).toBe('0.00');
    expect(Money.fromDecimal(125.25).toDecimalString()).toBe('125.25');
  });

  it('rejects negative values, more than 2 decimal places, and non-numeric strings', () => {
    expect(() => Money.fromDecimal('-1.00')).toThrow();
    expect(() => Money.fromDecimal('10.999')).toThrow();
    expect(() => Money.fromDecimal('abc')).toThrow();
    expect(() => Money.fromDecimal(NaN)).toThrow();
    expect(() => Money.fromDecimal(Infinity)).toThrow();
  });

  it('rejects negative or non-integer multipliers', () => {
    const price = Money.fromDecimal('25.00');
    expect(() => price.multiply(0)).toThrow();
    expect(() => price.multiply(-2)).toThrow();
    expect(() => price.multiply(1.5)).toThrow();
  });

  it('satisfies exact arithmetic properties across generated prices and ticket quantities', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 1_000_000 }),
        fc.integer({ min: 1, max: 500 }),
        (cents, qty) => {
          const decimalStr = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
          const unit = Money.fromDecimal(decimalStr);
          const total = unit.multiply(qty);

          expect(total.minorUnits).toBe(BigInt(cents) * BigInt(qty));
          expect(total.minorUnits >= 0n).toBe(true);
        },
      ),
    );
  });
});
