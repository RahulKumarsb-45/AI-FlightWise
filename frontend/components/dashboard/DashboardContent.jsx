'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plane, Plus, Loader2, X, ArrowUpRight, AlertCircle, RotateCcw } from 'lucide-react';
import { tripService } from '@/services/tripService';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { formatInr, formatIndianDate, formatDuration } from '@/utils/format';

const STATUS_META = {
  draft: { label: 'Draft', dot: 'bg-[var(--fw-text-muted)]' },
  optimized: { label: 'Optimized', dot: 'bg-[var(--fw-accent)]' },
  booked: { label: 'Booked', dot: 'bg-[var(--fw-positive)]' },
};

const PREFERENCE_LABELS = {
  balanced: 'Balanced',
  cheapest: 'Lowest fare',
  fastest: 'Shortest time',
};

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'optimized', label: 'Optimized' },
  { value: 'booked', label: 'Booked' },
  { value: 'draft', label: 'Draft' },
];

function getTripDayCount(departureDate, returnDate) {
  if (!departureDate || !returnDate) return null;
  const start = new Date(departureDate);
  const end = new Date(returnDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 ? diffDays + 1 : null;
}

function getRouteSummary(trip) {
  const topRec = trip.result_json?.recommendations?.[0];
  const destAirports = topRec?.destinationAirports?.map((a) => a.iata).filter(Boolean);
  const countries = trip.destination_countries?.join(', ') || 'Multi-city';
  const iataChain = destAirports?.length
    ? `${trip.origin_iata} → ${destAirports.join(' · ')}`
    : `${trip.origin_iata} → ${countries}`;
  const subtitle = destAirports?.length ? countries : null;
  const flightDuration = topRec?.totalDurationMinutes ? formatDuration(topRec.totalDurationMinutes) : null;
  const fareInr = topRec?.totalPriceInr ?? null;
  return { iataChain, subtitle, flightDuration, fareInr };
}

function StatusIndicator({ status }) {
  const meta = STATUS_META[status] || { label: status || 'Draft', dot: 'bg-[var(--fw-text-muted)]' };
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--fw-text-secondary)]">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

function StatCard({ label, value, meta }) {
  return (
    <div className="rounded-[var(--fw-radius-card)] border border-[var(--fw-border)] bg-[var(--fw-surface)] p-5">
      <p className="text-[13px] leading-5 text-[var(--fw-text-muted)]">{label}</p>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <p className="text-[28px] leading-none font-medium tabular-nums text-[var(--fw-text-primary)]">
          {value}
        </p>
        {meta && (
          <span className="font-mono text-xs text-[var(--fw-text-muted)] tabular-nums">
            {meta}
          </span>
        )}
      </div>
    </div>
  );
}

function TripRow({ trip, onUnsave }) {
  const { iataChain, subtitle, flightDuration, fareInr } = getRouteSummary(trip);
  const tripDays = getTripDayCount(trip.departure_date, trip.return_date);
  const travelersCount = Number(trip.travelers) || 1;
  const preferenceLabel = PREFERENCE_LABELS[trip.preference] || 'Balanced';
  const displayInr = fareInr ?? trip.budget_inr;

  return (
    <div className="group flex flex-col gap-3 px-5 py-4 transition-colors duration-150 ease-[var(--fw-ease)] hover:bg-[var(--fw-surface-raised)]/50 lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)_104px_136px_96px_32px] lg:items-center lg:gap-4">
      <Link
        href={`/trips/${trip.id}`}
        className="min-w-0 rounded-[var(--fw-radius-control)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)] focus-visible:ring-offset-2"
      >
        <div className="flex items-center gap-2 truncate">
          <span className="truncate font-mono text-[13px] font-medium text-[var(--fw-text-primary)] transition-colors duration-150 group-hover:text-[var(--fw-accent)]">
            {iataChain}
          </span>
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 text-[var(--fw-text-muted)] opacity-0 transition-opacity duration-150 group-hover:opacity-100"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--fw-text-muted)]">
          {subtitle && <span className="truncate">{subtitle}</span>}
          {subtitle && <span aria-hidden="true">·</span>}
          <span className="tabular-nums">
            {travelersCount} {travelersCount === 1 ? 'traveler' : 'travelers'}
          </span>
        </div>
      </Link>

      <div className="text-[13px] leading-5 text-[var(--fw-text-secondary)] tabular-nums">
        <div>
          {formatIndianDate(trip.departure_date)}
          {trip.return_date ? ` – ${formatIndianDate(trip.return_date)}` : ''}
        </div>
        <div className="mt-0.5 font-mono text-xs text-[var(--fw-text-muted)] tabular-nums">
          {flightDuration
            ? `${flightDuration} flight`
            : tripDays
              ? `${tripDays}d window`
              : 'One-way'}
        </div>
      </div>

      <div className="text-xs font-medium text-[var(--fw-text-secondary)]">
        {preferenceLabel}
      </div>

      <div className="lg:text-right">
        <div className="font-mono text-[13px] font-medium text-[var(--fw-text-primary)] tabular-nums">
          {displayInr ? formatInr(displayInr) : '—'}
        </div>
        {fareInr && trip.budget_inr ? (
          <div className="mt-0.5 font-mono text-[11px] text-[var(--fw-text-muted)] tabular-nums">
            Cap {formatInr(trip.budget_inr)}
          </div>
        ) : trip.budget_inr ? (
          <div className="mt-0.5 text-[11px] text-[var(--fw-text-muted)]">Target cap</div>
        ) : null}
      </div>

      <div className="lg:justify-self-start">
        <StatusIndicator status={trip.status} />
      </div>

      <div className={onUnsave ? 'flex justify-end' : 'hidden lg:block'}>
        {onUnsave && (
          <button
            type="button"
            onClick={() => onUnsave(trip.id)}
            aria-label="Remove from saved trips"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--fw-radius-control)] text-[var(--fw-text-muted)] transition-colors duration-150 ease-[var(--fw-ease)] hover:bg-danger-50 hover:text-[var(--fw-negative)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

function ErrorRow({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--fw-radius-card)] border border-[var(--fw-border)] bg-[var(--fw-surface)] px-5 py-4"
    >
      <div className="flex items-center gap-2.5 text-[13px] text-[var(--fw-text-secondary)]">
        <AlertCircle className="h-4 w-4 shrink-0 text-[var(--fw-negative)]" strokeWidth={1.5} aria-hidden="true" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-[var(--fw-radius-control)] border border-[var(--fw-border)] bg-[var(--fw-surface)] px-3 py-1.5 text-xs font-medium text-[var(--fw-text-primary)] transition-colors duration-150 ease-[var(--fw-ease)] hover:bg-[var(--fw-surface-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)]"
      >
        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        <span>Retry</span>
      </button>
    </div>
  );
}

function TripList({ trips, loading, isError, onRetry, loadingLabel, errorMessage, emptyMessage, onUnsave }) {
  if (loading) {
    return (
      <div className="rounded-[var(--fw-radius-card)] border border-[var(--fw-border)] bg-[var(--fw-surface)] px-5 py-6">
        <span role="status" className="inline-flex items-center gap-2 text-[13px] text-[var(--fw-text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--fw-text-muted)]" strokeWidth={1.5} aria-hidden="true" />
          <span>{loadingLabel}</span>
        </span>
      </div>
    );
  }

  if (isError) {
    return <ErrorRow message={errorMessage} onRetry={onRetry} />;
  }

  if (trips.length === 0) {
    return <EmptyRow message={emptyMessage} />;
  }

  return (
    <div className="overflow-hidden rounded-[var(--fw-radius-card)] border border-[var(--fw-border)] bg-[var(--fw-surface)]">
      <div className="hidden border-b border-[var(--fw-border)] bg-[var(--fw-surface-raised)]/60 px-5 py-2.5 text-xs font-medium text-[var(--fw-text-muted)] lg:grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.1fr)_104px_136px_96px_32px] lg:gap-4">
        <span>Route & connections</span>
        <span>Dates & duration</span>
        <span>Priority</span>
        <span className="text-right">Price / cap (INR)</span>
        <span>Status</span>
        <span className="sr-only">Actions</span>
      </div>
      <div className="divide-y divide-[var(--fw-border)]">
        {trips.map((trip) => (
          <TripRow
            key={onUnsave ? trip.saved_id : trip.id}
            trip={trip}
            onUnsave={onUnsave}
          />
        ))}
      </div>
    </div>
  );
}

function EmptyRow({ message }) {
  return (
    <div className="rounded-[var(--fw-radius-card)] border border-dashed border-[var(--fw-border-strong)] bg-[var(--fw-surface)] p-8 text-center">
      <Plane className="mx-auto h-4 w-4 text-[var(--fw-text-muted)]" strokeWidth={1.5} aria-hidden="true" />
      <p className="mt-2 text-[13px] leading-5 text-[var(--fw-text-secondary)]">{message}</p>
    </div>
  );
}

function DashboardContent() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState('all');

  const {
    data: trips = [],
    isLoading: tripsLoading,
    isError: tripsError,
    refetch: refetchTrips,
  } = useQuery({
    queryKey: ['trips'],
    queryFn: () => tripService.listTrips(),
  });

  const {
    data: savedTrips = [],
    isLoading: savedLoading,
    isError: savedError,
    refetch: refetchSaved,
  } = useQuery({
    queryKey: ['saved-trips'],
    queryFn: () => tripService.listSaved(),
  });

  const optimizedCount = trips.filter((t) => t.status === 'optimized').length;
  const budgetedTrips = trips.filter((t) => Number(t.budget_inr) > 0);
  const avgBudgetInr = budgetedTrips.length
    ? Math.round(
        budgetedTrips.reduce((sum, t) => sum + Number(t.budget_inr), 0) / budgetedTrips.length
      )
    : 0;

  const filteredTrips =
    statusFilter === 'all' ? trips : trips.filter((t) => t.status === statusFilter);

  async function handleUnsave(tripId) {
    try {
      await tripService.unsaveTrip(tripId);
      queryClient.invalidateQueries({ queryKey: ['saved-trips'] });
      toast({ variant: 'info', title: 'Removed from saved trips' });
    } catch (err) {
      toast({ variant: 'error', title: 'Could not remove trip', description: err.message });
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] leading-[1.15] font-medium tracking-[-0.01em] text-[var(--fw-text-primary)]">
            Route intelligence
          </h1>
          <p className="mt-1 text-[14px] leading-5 text-[var(--fw-text-secondary)]">
            Compare multi-city connections, travel durations, and INR budgets
          </p>
        </div>
        <Link href="/search" className="rounded-[var(--fw-radius-control)]">
          <Button
            variant="primary"
            size="md"
            className="h-10 rounded-[var(--fw-radius-control)] bg-[var(--fw-accent)] px-4 text-[14px] font-medium text-white shadow-none transition-colors duration-150 ease-[var(--fw-ease)] hover:bg-[var(--fw-accent-hover)] hover:shadow-none"
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>New flight search</span>
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Recent route searches"
          value={tripsLoading || tripsError ? '—' : trips.length}
          meta={!tripsLoading && !tripsError && optimizedCount > 0 ? `${optimizedCount} optimized` : null}
        />
        <StatCard
          label="Saved itineraries"
          value={savedLoading || savedError ? '—' : savedTrips.length}
        />
        <StatCard
          label="Average target cap"
          value={tripsLoading || tripsError ? '—' : avgBudgetInr > 0 ? formatInr(avgBudgetInr) : '—'}
          meta={!tripsLoading && !tripsError && budgetedTrips.length > 0 ? `${budgetedTrips.length} with cap` : null}
        />
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[14px] leading-5 font-medium text-[var(--fw-text-primary)]">
              Recent route searches
            </h2>
            {!tripsLoading && !tripsError && filteredTrips.length > 0 && (
              <span className="font-mono text-xs text-[var(--fw-text-muted)] tabular-nums">
                {filteredTrips.length}
              </span>
            )}
          </div>
          <div
            role="group"
            aria-label="Filter recent trips by status"
            className="inline-flex max-w-full flex-wrap items-center rounded-[var(--fw-radius-control)] border border-[var(--fw-border)] bg-[var(--fw-surface)] p-0.5"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.value)}
                  className={`rounded-[6px] px-2.5 py-1 text-xs font-medium transition-colors duration-150 ease-[var(--fw-ease)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)] ${
                    active
                      ? 'bg-[var(--fw-surface-raised)] text-[var(--fw-text-primary)]'
                      : 'text-[var(--fw-text-muted)] hover:text-[var(--fw-text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
        <TripList
          trips={filteredTrips}
          loading={tripsLoading}
          isError={tripsError}
          onRetry={refetchTrips}
          loadingLabel="Loading recent route searches"
          errorMessage="Could not load recent route searches"
          emptyMessage={
            statusFilter === 'all'
              ? 'No route searches yet — start a flight search to compare options'
              : `No ${statusFilter} routes found`
          }
        />
      </section>

      <section>
        <div className="mb-3 flex items-baseline gap-2">
          <h2 className="text-[14px] leading-5 font-medium text-[var(--fw-text-primary)]">
            Saved itineraries
          </h2>
          {!savedLoading && !savedError && savedTrips.length > 0 && (
            <span className="font-mono text-xs text-[var(--fw-text-muted)] tabular-nums">
              {savedTrips.length}
            </span>
          )}
        </div>
        <TripList
          trips={savedTrips}
          loading={savedLoading}
          isError={savedError}
          onRetry={refetchSaved}
          loadingLabel="Loading saved itineraries"
          errorMessage="Could not load saved itineraries"
          emptyMessage="No saved itineraries yet — save a route from your optimization results"
          onUnsave={handleUnsave}
        />
      </section>
    </div>
  );
}

export { DashboardContent };
