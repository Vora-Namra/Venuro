import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { Button } from '../../design-system/Button';
import { Input, Select } from '../../design-system/Input';
import { CATEGORY_LABELS } from '../../lib/format';
import { EVENT_CATEGORIES, type EventCategory } from '../../lib/types';
import type { EventSearchParams } from './eventQueries';

interface EventFiltersProps {
  filters: EventSearchParams;
  onChange: (next: Partial<EventSearchParams>) => void;
  onReset: () => void;
}

export function EventFilters({ filters, onChange, onReset }: EventFiltersProps) {
  return (
    <section
      aria-label="Filter upcoming events"
      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Search &amp; Filters</span>
        </div>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Input
            label="Event, Venue, or Code"
            placeholder="Search concerts, venues..."
            value={filters.q ?? ''}
            onChange={(e) => onChange({ q: e.target.value, page: 1 })}
          />
          <Search
            className="pointer-events-none absolute right-3 top-8.5 h-4 w-4 text-[var(--text-muted)]"
            aria-hidden="true"
          />
        </div>

        <Select
          label="Category"
          value={filters.category ?? ''}
          onChange={(e) =>
            onChange({ category: (e.target.value as EventCategory | '') ?? '', page: 1 })
          }
        >
          <option value="">All categories</option>
          {EVENT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </Select>

        <Input
          label="Venue"
          placeholder="Filter by venue"
          value={filters.venue ?? ''}
          onChange={(e) => onChange({ venue: e.target.value, page: 1 })}
        />

        <Select
          label="Sort by"
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':') as [
              EventSearchParams['sortBy'],
              EventSearchParams['sortOrder'],
            ];
            onChange({ sortBy, sortOrder, page: 1 });
          }}
        >
          <option value="eventDate:asc">Date: Soonest first</option>
          <option value="eventDate:desc">Date: Latest first</option>
          <option value="ticketPrice:asc">Price: Low to high</option>
          <option value="ticketPrice:desc">Price: High to low</option>
          <option value="name:asc">Name: A to Z</option>
        </Select>

        <Input
          label="From date"
          type="date"
          className="cursor-pointer"
          value={filters.startDate ?? ''}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker?.();
            } catch {
              // Ignore browsers blocking programmatic showPicker
            }
          }}
          onChange={(e) => onChange({ startDate: e.target.value, page: 1 })}
        />

        <Input
          label="To date"
          type="date"
          className="cursor-pointer"
          value={filters.endDate ?? ''}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker?.();
            } catch {
              // Ignore browsers blocking programmatic showPicker
            }
          }}
          onChange={(e) => onChange({ endDate: e.target.value, page: 1 })}
        />

        <Input
          label="Min price ($)"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={filters.minPrice ?? ''}
          onChange={(e) => onChange({ minPrice: e.target.value, page: 1 })}
        />

        <Input
          label="Max price ($)"
          type="number"
          min="0"
          step="0.01"
          placeholder="500.00"
          value={filters.maxPrice ?? ''}
          onChange={(e) => onChange({ maxPrice: e.target.value, page: 1 })}
        />
      </div>
    </section>
  );
}
