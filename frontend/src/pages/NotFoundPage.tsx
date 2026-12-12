import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="font-mono-tabular text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
        404
      </p>
      <h1 className="mt-2 font-display text-5xl text-[var(--text-primary)]">Page not found</h1>
      <p className="mt-3 text-sm text-[var(--text-secondary)]">
        The page or performance listing you requested is unavailable.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
      >
        Return to discovery
      </Link>
    </div>
  );
}
