import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-[var(--bg-subtle)] ${className}`}
    />
  );
}

export function Alert({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'error' | 'success' | 'info';
  title?: string;
  children: ReactNode;
}) {
  const styles = {
    error: 'border-[#efc4c4] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]',
    success: 'border-[#c3e4d1] bg-[var(--status-confirmed-bg)] text-[var(--status-confirmed-fg)]',
    info: 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]',
  };

  const Icon = tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-md border px-4 py-3 text-sm ${styles[tone]}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-14 text-center">
      <div className="mb-3 rounded-full bg-[var(--bg-subtle)] p-3 text-[var(--text-secondary)]">
        {icon}
      </div>
      <h3 className="font-display text-2xl text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--text-secondary)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
