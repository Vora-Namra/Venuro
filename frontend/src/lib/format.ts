import type { EventCategory } from './types';

export function formatCurrency(decimalString: string): string {
  const num = Number(decimalString);
  if (!Number.isFinite(num)) return `$${decimalString}`;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Exact integer minor-unit preview multiplication matching backend Money logic.
 */
export function calculateDecimalTotal(unitPriceDecimal: string, tickets: number): string {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(unitPriceDecimal.trim());
  if (!match || !Number.isInteger(tickets) || tickets < 1) {
    return '0.00';
  }
  const minor =
    BigInt(match[1] ?? '0') * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
  const total = minor * BigInt(tickets);
  const whole = total / 100n;
  const cents = total % 100n;
  return `${whole.toString()}.${cents.toString().padStart(2, '0')}`;
}

export function formatEventDate(isoDate: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoDate));
}

export function formatDateParts(isoDate: string): { month: string; day: string; time: string } {
  const d = new Date(isoDate);
  return {
    month: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(d).toUpperCase(),
    day: new Intl.DateTimeFormat(undefined, { day: '2-digit' }).format(d),
    time: new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(d),
  };
}

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
  WORKSHOP: 'Workshop',
  FESTIVAL: 'Festival',
  OTHER: 'Other',
};

export const CATEGORY_PLATE_STYLES: Record<EventCategory, string> = {
  CONCERT: 'bg-[#1D242B] text-[#FAF8F5]',
  CONFERENCE: 'bg-[#232D26] text-[#FAF8F5]',
  SPORTS: 'bg-[#2E241E] text-[#FAF8F5]',
  THEATRE: 'bg-[#2B1F27] text-[#FAF8F5]',
  WORKSHOP: 'bg-[#1F2929] text-[#FAF8F5]',
  FESTIVAL: 'bg-[#33221D] text-[#FAF8F5]',
  OTHER: 'bg-[#262523] text-[#FAF8F5]',
};

export function isEventStarted(isoDate: string, nowMs = Date.now()): boolean {
  return new Date(isoDate).getTime() <= nowMs;
}
