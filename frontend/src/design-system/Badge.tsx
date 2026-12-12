import type { ReactNode } from 'react';

type BadgeTone = 'neutral' | 'confirmed' | 'cancelled' | 'warning' | 'danger' | 'accent';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  confirmed: 'bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-fg)] border-[#c3e4d1]',
  cancelled:
    'bg-[var(--status-cancelled-bg)] text-[var(--status-cancelled-fg)] border-[var(--border-subtle)]',
  warning: 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[#f2d2b6]',
  danger: 'bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[#efc4c4]',
  accent: 'bg-[#faece8] text-[var(--accent)] border-[#f0c7bd]',
};

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
