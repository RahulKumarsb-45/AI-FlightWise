'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Search } from 'lucide-react';
import { AirportAutocomplete } from './AirportAutocomplete';
import { CountryMultiSelect, MAX_COUNTRIES } from './CountryMultiSelect';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import { trackFlightSearch } from '@/lib/analytics';

const todayStr = () => new Date().toISOString().split('T')[0];

const schema = z
  .object({
    originAirport: z.object({ iata: z.string() }, { required_error: 'Pick a departure airport' }),
    destinationCountries: z.array(z.string()).min(1, 'Pick at least one country').max(MAX_COUNTRIES),
    departureDate: z.string().min(1, 'Pick a departure date'),
    returnDate: z.string().optional().or(z.literal('')),
    dateFlexible: z.boolean(),
    travelers: z.coerce.number().int().min(1).max(9),
    budgetInr: z.coerce.number().min(1000, 'Budget must be at least ₹1,000').optional().or(z.literal('')),
    preference: z.enum(['cheapest', 'fastest', 'balanced']),
    nearbyAirportsEnabled: z.boolean(),
  })
  .refine((d) => !d.returnDate || d.returnDate >= d.departureDate, {
    message: 'Return date must be after departure',
    path: ['returnDate'],
  });

const PREFERENCES = [
  { value: 'cheapest', label: 'Cheapest' },
  { value: 'fastest', label: 'Fastest' },
  { value: 'balanced', label: 'Balanced' },
];

const INPUT_CLASS =
  'h-11 rounded-[var(--fw-radius-control)] border-[var(--fw-border-strong)] bg-[var(--fw-surface)] px-3 text-[14px] text-[var(--fw-text-primary)] placeholder:text-[var(--fw-text-muted)] tabular-nums transition-colors duration-150 ease-[var(--fw-ease)] focus-visible:outline-none focus-visible:border-[var(--fw-accent)] focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)]/20';

function SearchForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      destinationCountries: [],
      departureDate: todayStr(),
      returnDate: '',
      dateFlexible: false,
      travelers: 1,
      budgetInr: '',
      preference: 'balanced',
      nearbyAirportsEnabled: true,
    },
  });

  const dateFlexible = watch('dateFlexible');
  const originAirport = watch('originAirport');
  const destinationCountries = watch('destinationCountries');

  function onSubmit(values) {
    setSubmitting(true);
    const params = new URLSearchParams({
      origin: values.originAirport.iata,
      destinations: values.destinationCountries.join(','),
      departureDate: values.departureDate,
      dateFlexible: String(values.dateFlexible),
      travelers: String(values.travelers),
      preference: values.preference,
      nearbyAirportsEnabled: String(values.nearbyAirportsEnabled),
    });
    if (values.returnDate) params.set('returnDate', values.returnDate);
    if (values.budgetInr) params.set('budgetInr', String(values.budgetInr));

    trackFlightSearch({
      origin: values.originAirport.iata,
      destinations: values.destinationCountries,
      tripType: values.returnDate ? 'round_trip' : 'one_way',
      travelers: values.travelers,
      preference: values.preference,
      dateFlexible: values.dateFlexible,
      nearbyAirportsEnabled: values.nearbyAirportsEnabled,
    });

    router.push(`/results?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-[var(--fw-radius-card)] border border-[var(--fw-border)] bg-[var(--fw-surface)] p-6 sm:p-8"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-medium text-[var(--fw-text-primary)]">
          Route & connections
        </h2>
        {(originAirport?.iata || destinationCountries?.length > 0) && (
          <span className="font-mono text-xs text-[var(--fw-text-muted)]">
            {originAirport?.iata || '---'} → {destinationCountries?.length ? destinationCountries.join(' · ') : '---'}
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Controller
          name="originAirport"
          control={control}
          render={({ field }) => (
            <AirportAutocomplete
              label="Flying from"
              value={field.value}
              onChange={field.onChange}
              error={errors.originAirport?.message}
            />
          )}
        />

        <Controller
          name="destinationCountries"
          control={control}
          render={({ field }) => (
            <CountryMultiSelect
              value={field.value}
              onChange={field.onChange}
              error={errors.destinationCountries?.message}
            />
          )}
        />
      </div>

      <div className="mt-6 border-t border-[var(--fw-border)] pt-6">
        <h2 className="mb-4 text-[14px] font-medium text-[var(--fw-text-primary)]">
          Schedule, budget & travelers
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            label={<span className="text-[13px] font-medium text-[var(--fw-text-secondary)]">Departure date</span>}
            type="date"
            min={todayStr()}
            helperText="Outbound leg"
            className={INPUT_CLASS}
            error={errors.departureDate?.message}
            {...register('departureDate')}
          />

          <Input
            label={<span className="text-[13px] font-medium text-[var(--fw-text-secondary)]">Return date</span>}
            type="date"
            helperText="Leave blank for one-way"
            className={INPUT_CLASS}
            error={errors.returnDate?.message}
            {...register('returnDate')}
          />

          <Input
            type="number"
            placeholder="80000"
            label={<span className="text-[13px] font-medium text-[var(--fw-text-secondary)]">Budget cap (INR)</span>}
            helperText="Optional ceiling"
            className={cn(INPUT_CLASS, 'font-mono')}
            error={errors.budgetInr?.message}
            {...register('budgetInr')}
          />

          <Input
            type="number"
            min={1}
            max={9}
            label={<span className="text-[13px] font-medium text-[var(--fw-text-secondary)]">Travelers</span>}
            helperText="1 to 9 passengers"
            className={cn(INPUT_CLASS, 'font-mono')}
            error={errors.travelers?.message}
            {...register('travelers')}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-6 border-t border-[var(--fw-border)] pt-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div className="space-y-3">
          <div>
            <label className="flex cursor-pointer items-start gap-2.5 sm:items-center">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded-[4px] border-[var(--fw-border-strong)] text-[var(--fw-accent)] focus:ring-[var(--fw-accent)] sm:mt-0"
                aria-describedby={dateFlexible ? 'date-flexible-hint' : undefined}
                {...register('dateFlexible')}
              />
              <span className="text-[14px] font-medium text-[var(--fw-text-primary)]">
                Flexible dates{' '}
                <span className="font-normal text-[var(--fw-text-muted)]">
                  search ±3 days for lower fares
                </span>
              </span>
            </label>
            {dateFlexible && (
              <p id="date-flexible-hint" className="ml-6 mt-1 text-xs text-[var(--fw-accent)]">
                Evaluates departure and return flights across the surrounding 7-day window
              </p>
            )}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 sm:items-center">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded-[4px] border-[var(--fw-border-strong)] text-[var(--fw-accent)] focus:ring-[var(--fw-accent)] sm:mt-0"
              {...register('nearbyAirportsEnabled')}
            />
            <span className="text-[14px] font-medium text-[var(--fw-text-primary)]">
              Include nearby airports{' '}
              <span className="font-normal text-[var(--fw-text-muted)]">
                evaluates alternate hubs within ~300km
              </span>
            </span>
          </label>
        </div>

        <div>
          <span
            id="optimize-for-label"
            className="mb-2 block text-[13px] font-medium text-[var(--fw-text-secondary)]"
          >
            Optimization priority
          </span>
          <Controller
            name="preference"
            control={control}
            render={({ field }) => (
              <div
                role="radiogroup"
                aria-labelledby="optimize-for-label"
                className="inline-flex max-w-full flex-wrap rounded-[var(--fw-radius-control)] border border-[var(--fw-border)] bg-[var(--fw-surface-raised)] p-0.5"
              >
                {PREFERENCES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    role="radio"
                    aria-checked={field.value === p.value}
                    tabIndex={field.value === p.value ? 0 : -1}
                    onClick={() => field.onChange(p.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                      e.preventDefault();
                      const currentIndex = PREFERENCES.findIndex((pref) => pref.value === field.value);
                      const delta = e.key === 'ArrowRight' ? 1 : -1;
                      const nextIndex = (currentIndex + delta + PREFERENCES.length) % PREFERENCES.length;
                      field.onChange(PREFERENCES[nextIndex].value);
                      const siblings = Array.from(e.currentTarget.parentElement?.children || []);
                      siblings[nextIndex]?.focus();
                    }}
                    className={cn(
                      'rounded-[6px] px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150 ease-[var(--fw-ease)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fw-accent)]',
                      field.value === p.value
                        ? 'bg-[var(--fw-surface)] text-[var(--fw-text-primary)] shadow-[0_1px_2px_rgba(17,24,39,0.06)]'
                        : 'text-[var(--fw-text-muted)] hover:text-[var(--fw-text-primary)]'
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          />
        </div>
      </div>

      <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[var(--fw-border)] pt-6 sm:flex-row">
        <Button
          type="submit"
          size="lg"
          loading={submitting}
          className="h-11 w-full rounded-[var(--fw-radius-control)] bg-[var(--fw-accent)] px-5 text-[14px] font-medium text-white shadow-none transition-colors duration-150 ease-[var(--fw-ease)] hover:bg-[var(--fw-accent-hover)] hover:shadow-none sm:w-auto"
        >
          <Search className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          <span>Optimize flight journey</span>
        </Button>
        <span className="text-xs text-[var(--fw-text-muted)]">
          Evaluates alternate hubs, flexible dates, and multi-city permutations
        </span>
      </div>
    </form>
  );
}

export { SearchForm };
