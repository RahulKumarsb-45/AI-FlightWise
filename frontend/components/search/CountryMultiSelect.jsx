'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, ChevronDown } from 'lucide-react';
import { airportService } from '@/services/airportService';
import { cn } from '@/lib/utils';

const MAX_COUNTRIES = 4; // matches backend config.optimizer.maxCountriesPerTrip

function CountryOption({ country, onSelect }) {
  return (
    <li role="presentation">
      <button
        type="button"
        role="option"
        aria-selected={false}
        onClick={() => onSelect(country.countryCode)}
        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-[13px] text-[var(--fw-text-primary)] transition-colors duration-150 ease-[var(--fw-ease)] hover:bg-[var(--fw-surface-raised)]/60"
      >
        <span className="w-6 shrink-0 font-mono text-xs font-medium text-[var(--fw-text-muted)]">
          {country.countryCode}
        </span>
        <span className="truncate font-medium">{country.country}</span>
        <span className="ml-auto shrink-0 text-xs text-[var(--fw-text-muted)]">{country.region}</span>
      </button>
    </li>
  );
}

function CountryMultiSelect({ value = [], onChange, error }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const triggerId = useId();
  const labelId = useId();
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    function handleEscape(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const { data: countries = [], isLoading, isError } = useQuery({
    queryKey: ['countries'],
    queryFn: () => airportService.listCountries(),
    staleTime: 24 * 60 * 60 * 1000, // country list never changes within a session
  });

  const selected = countries.filter((c) => value.includes(c.countryCode));
  const atMax = value.length >= MAX_COUNTRIES;

  const q = query.trim().toLowerCase();
  const selectable = useMemo(
    () => countries.filter((c) => !value.includes(c.countryCode)),
    [countries, value]
  );

  // Full, unbounded search across the complete country dataset — no slicing.
  const searchResults = useMemo(() => {
    if (!q) return null;
    return selectable.filter((c) => c.country.toLowerCase().includes(q));
  }, [selectable, q]);

  // Popular-destinations quick-pick shortlist, shown only while the person
  // hasn't typed a search query yet.
  const popular = useMemo(() => selectable.filter((c) => c.popular), [selectable]);
  const all = selectable;

  function addCountry(countryCode) {
    if (atMax) return;
    onChange([...value, countryCode]);
    setQuery('');
  }

  function removeCountry(countryCode) {
    onChange(value.filter((c) => c !== countryCode));
  }

  return (
    <div className="relative" ref={containerRef}>
      <label
        id={labelId}
        htmlFor={triggerId}
        className="mb-1.5 block text-[13px] font-medium text-[var(--fw-text-secondary)]"
      >
        Destination countries
        <span className="ml-1.5 font-normal text-[var(--fw-text-muted)]">up to {MAX_COUNTRIES}</span>
      </label>

      {/*
        A <div role="button"> rather than a real <button> here: the chips
        inside need to be real, individually keyboard-focusable <button>
        elements (see "Remove" below) and a <button> cannot contain nested
        interactive controls without breaking the DOM/HTML spec and
        assistive-tech behavior.
      */}
      <div
        id={triggerId}
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${labelId} ${triggerId}`}
        onClick={() => !atMax && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (atMax) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className={cn(
          'flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-[var(--fw-radius-control)] border bg-[var(--fw-surface)] px-3 py-1.5 text-left transition-colors duration-150 ease-[var(--fw-ease)]',
          'border-[var(--fw-border-strong)] focus-visible:outline-none focus-visible:border-[var(--fw-accent)] focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)]/20',
          error && 'border-[var(--fw-negative)] focus-visible:border-[var(--fw-negative)] focus-visible:ring-danger-100',
          atMax && 'cursor-default'
        )}
      >
        {selected.length === 0 && (
          <span className="px-0.5 text-[14px] text-[var(--fw-text-muted)]">
            Select up to {MAX_COUNTRIES} countries
          </span>
        )}
        {selected.map((c) => (
          <span
            key={c.countryCode}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--fw-border)] bg-[var(--fw-surface-raised)] py-1 pl-2 pr-1 text-[13px] font-medium text-[var(--fw-text-primary)]"
          >
            <span className="font-mono text-[11px] font-medium text-[var(--fw-text-muted)]">
              {c.countryCode}
            </span>
            <span>{c.country}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeCountry(c.countryCode);
              }}
              className="rounded-[4px] p-0.5 text-[var(--fw-text-muted)] transition-colors duration-150 hover:bg-[var(--fw-surface)] hover:text-[var(--fw-text-primary)]"
              aria-label={`Remove ${c.country}`}
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </span>
        ))}
        {!atMax && (
          <ChevronDown
            className="ml-auto h-4 w-4 shrink-0 text-[var(--fw-text-muted)]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-[var(--fw-negative)]">{error}</p>}
      {atMax && (
        <p className="mt-1.5 text-xs text-[var(--fw-text-muted)]">
          Maximum of {MAX_COUNTRIES} countries selected
        </p>
      )}

      {open && !atMax && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-[var(--fw-radius-card)] border border-[var(--fw-border)] bg-[var(--fw-surface)] shadow-[0_8px_24px_rgba(17,24,39,0.08)]">
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search countries"
            aria-label="Search countries"
            className="w-full border-b border-[var(--fw-border)] px-3.5 py-2.5 text-[13px] text-[var(--fw-text-primary)] placeholder:text-[var(--fw-text-muted)] outline-none focus:bg-[var(--fw-surface-raised)]/40"
          />
          <ul role="listbox" aria-label="Countries" className="max-h-72 overflow-auto py-1">
            {isLoading && (
              <li className="px-3.5 py-2.5 text-[13px] text-[var(--fw-text-muted)]">Loading countries</li>
            )}

            {!isLoading && isError && (
              <li className="px-3.5 py-2.5 text-[13px] text-[var(--fw-negative)]">
                Could not load countries
              </li>
            )}

            {!isLoading && !isError && q && (
              <>
                {searchResults.length === 0 && (
                  <li className="px-3.5 py-2.5 text-[13px] text-[var(--fw-text-muted)]">No matches</li>
                )}
                {searchResults.map((c) => (
                  <CountryOption key={c.countryCode} country={c} onSelect={addCountry} />
                ))}
              </>
            )}

            {!isLoading && !isError && !q && (
              <>
                {popular.length > 0 && (
                  <>
                    <li className="px-3.5 pb-1 pt-2 text-xs font-medium text-[var(--fw-text-muted)]">
                      Popular destinations
                    </li>
                    {popular.map((c) => (
                      <CountryOption key={c.countryCode} country={c} onSelect={addCountry} />
                    ))}
                  </>
                )}
                {all.length > 0 && (
                  <>
                    <li className="px-3.5 pb-1 pt-2.5 text-xs font-medium text-[var(--fw-text-muted)]">
                      All countries
                    </li>
                    {all.map((c) => (
                      <CountryOption key={c.countryCode} country={c} onSelect={addCountry} />
                    ))}
                  </>
                )}
                {popular.length === 0 && all.length === 0 && (
                  <li className="px-3.5 py-2.5 text-[13px] text-[var(--fw-text-muted)]">No matches</li>
                )}
              </>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export { CountryMultiSelect, MAX_COUNTRIES };
