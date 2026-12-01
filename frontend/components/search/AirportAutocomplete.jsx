'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plane, Loader2 } from 'lucide-react';
import { airportService } from '@/services/airportService';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';

function AirportAutocomplete({ label, placeholder = 'City or airport code', value, onChange, error }) {
  const listboxId = useId();
  const inputId = useId();
  const errorId = useId();
  const [query, setQuery] = useState(value?.city ? `${value.city} (${value.iata})` : '');
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const debouncedQuery = useDebounce(query, 250);

  const { data: results = [], isFetching, isError } = useQuery({
    queryKey: ['airport-search', debouncedQuery],
    queryFn: () => airportService.search(debouncedQuery, 8),
    enabled: debouncedQuery.trim().length > 0 && open,
    staleTime: 60 * 60 * 1000, // airport data barely changes; cache generously
  });

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function selectAirport(airport) {
    onChange(airport);
    setQuery(`${airport.city} (${airport.iata})`);
    setOpen(false);
    setHighlightedIndex(-1);
  }

  function handleKeyDown(e) {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      selectAirport(results[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  const activeOptionId =
    highlightedIndex >= 0 && results[highlightedIndex] ? `${listboxId}-option-${highlightedIndex}` : undefined;

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-medium text-[var(--fw-text-secondary)]">
          {label}
        </label>
      )}
      <div className="relative">
        <Plane
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fw-text-muted)]"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            onChange(null); // clear selection until a new one is made
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'h-11 w-full rounded-[var(--fw-radius-control)] border bg-[var(--fw-surface)] pl-10 pr-9 text-[14px] text-[var(--fw-text-primary)] placeholder:text-[var(--fw-text-muted)] transition-colors duration-150 ease-[var(--fw-ease)]',
            'border-[var(--fw-border-strong)] focus-visible:outline-none focus-visible:border-[var(--fw-accent)] focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)]/20',
            error && 'border-[var(--fw-negative)] focus-visible:border-[var(--fw-negative)] focus-visible:ring-danger-100'
          )}
        />
        {isFetching && (
          <Loader2
            className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[var(--fw-text-muted)]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        )}
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs text-[var(--fw-negative)]">
          {error}
        </p>
      )}

      {/* Announces result count changes to screen reader users */}
      <p className="sr-only" role="status" aria-live="polite">
        {open && debouncedQuery.trim().length > 0 && !isFetching
          ? isError
            ? 'Could not load airports'
            : `${results.length} airport${results.length === 1 ? '' : 's'} found`
          : ''}
      </p>

      {open && debouncedQuery.trim().length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-[var(--fw-radius-card)] border border-[var(--fw-border)] bg-[var(--fw-surface)] py-1 shadow-[0_8px_24px_rgba(17,24,39,0.08)]"
        >
          {isError && !isFetching && (
            <li className="px-4 py-3 text-[13px] text-[var(--fw-negative)]">
              Could not load airports
            </li>
          )}
          {!isError && results.length === 0 && !isFetching && (
            <li className="px-4 py-3 text-[13px] text-[var(--fw-text-muted)]">
              No airports found for &quot;{debouncedQuery}&quot;
            </li>
          )}
          {results.map((airport, idx) => (
            <li key={airport.iata}>
              <button
                id={`${listboxId}-option-${idx}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={idx === highlightedIndex}
                onClick={() => selectAirport(airport)}
                onMouseEnter={() => setHighlightedIndex(idx)}
                className={cn(
                  'flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] transition-colors duration-150 ease-[var(--fw-ease)]',
                  idx === highlightedIndex
                    ? 'bg-[var(--fw-surface-raised)] text-[var(--fw-text-primary)]'
                    : 'hover:bg-[var(--fw-surface-raised)]/60'
                )}
              >
                <span className="min-w-0">
                  <span className="font-medium text-[var(--fw-text-primary)]">{airport.city}</span>
                  <span className="text-[var(--fw-text-secondary)]"> · {airport.country}</span>
                  <br />
                  <span className="block truncate text-xs text-[var(--fw-text-muted)]">{airport.name}</span>
                </span>
                <span className="shrink-0 rounded-[6px] border border-[var(--fw-border)] bg-[var(--fw-surface-raised)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--fw-text-primary)]">
                  {airport.iata}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export { AirportAutocomplete };
