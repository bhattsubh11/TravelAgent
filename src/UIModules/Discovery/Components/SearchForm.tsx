import {
  ArrowRight,
  CalendarDays,
  Heart,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import type { TravelSearchRequest } from '@/core/model/travel';
import { Combobox } from '@/shared/ui/combobox';
import { Button } from '@/shared/ui/button';
import type { useDiscoveryViewModel } from '../ViewModels/useDiscoveryViewModel';
function FieldError({
  name,
  form,
}: {
  name: keyof TravelSearchRequest;
  form: UseFormReturn<TravelSearchRequest>;
}) {
  const error = form.formState.errors[name];
  // An invalid array item reports under `preferences[index]`, not on the array itself.
  const message =
    error?.message ?? (Array.isArray(error) ? error.find(Boolean)?.message : undefined);
  return error ? (
    <p id={`${name}-error`} className="field-error" role="alert">
      {message}
    </p>
  ) : null;
}
export function SearchForm({ vm }: { vm: ReturnType<typeof useDiscoveryViewModel> }) {
  const {
    register,
    formState: { errors },
  } = vm.form;
  const describe = (name: keyof TravelSearchRequest) => ({
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });
  return (
    <section id="plan" className="search-panel scroll-mt-8" aria-labelledby="search-heading">
      <div className="search-heading">
        <div>
          <span className="eyebrow">YOUR NEXT CHAPTER</span>
          <h2 id="search-heading" className="font-display text-3xl">
            A getaway that feels like you.
          </h2>
        </div>
      </div>
      <form onSubmit={vm.submit} noValidate aria-label="Find your escape">
        <fieldset disabled={vm.isSubmitting} className="border-0 p-0">
          <legend className="sr-only">Trip preferences</legend>
          <div className="search-grid">
            <div>
              <label className="field-label" htmlFor="country">
                <MapPin /> Country
              </label>
              <Combobox
                id="country"
                value={vm.country}
                options={vm.countries.map((c) => ({ value: c.code, label: c.name }))}
                onChange={vm.selectCountry}
                invalid={!!errors.country}
                describedBy={errors.country ? 'country-error' : undefined}
              />
              <FieldError name="country" form={vm.form} />
              {vm.countriesFailed && (
                <p className="field-error" role="alert">
                  Countries could not be loaded.{' '}
                  <button type="button" className="underline" onClick={vm.reloadCountries}>
                    Try again
                  </button>
                </p>
              )}
            </div>
            <div>
              <label className="field-label" htmlFor="destination">
                Destination <span className="font-normal">(optional)</span>
              </label>
              <input
                id="destination"
                type="text"
                maxLength={120}
                placeholder="Whole country"
                className="field-control"
                {...register('destination')}
                {...describe('destination')}
              />
              <FieldError name="destination" form={vm.form} />
            </div>
            <div>
              <label className="field-label" htmlFor="origin">
                Travelling from <span className="font-normal">(optional)</span>
              </label>
              <input
                id="origin"
                type="text"
                maxLength={120}
                placeholder="Your city"
                className="field-control"
                {...register('origin')}
                {...describe('origin')}
              />
              <FieldError name="origin" form={vm.form} />
            </div>
            <div>
              <label className="field-label" htmlFor="budget">
                <Wallet /> Budget for {vm.travellers === 1 ? '1 person' : `${vm.travellers} people`}
              </label>
              <div className="flex gap-1.5">
                <select
                  aria-label="Currency"
                  className="field-control !w-[4.75rem] shrink-0"
                  {...register('currency')}
                  {...describe('currency')}
                >
                  {vm.currencies.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <input
                  id="budget"
                  type="number"
                  min="1"
                  className="field-control"
                  {...register('budget', { valueAsNumber: true })}
                  {...describe('budget')}
                />
              </div>
              <FieldError name="budget" form={vm.form} />
              <FieldError name="currency" form={vm.form} />
            </div>
            <div>
              <span className="field-label" id="travellers-label">
                <Users /> Travellers
              </span>
              <div
                role="group"
                aria-labelledby="travellers-label"
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  aria-label="Remove a traveller"
                  className="preference-chip"
                  disabled={vm.travellers <= 1}
                  onClick={() => vm.setTravellers(vm.travellers - 1)}
                >
                  <Minus size={13} />
                </button>
                <output className="min-w-8 text-center" aria-live="polite">
                  {vm.travellers}
                </output>
                <button
                  type="button"
                  aria-label="Add a traveller"
                  className="preference-chip"
                  disabled={vm.travellers >= vm.maxTravellers}
                  onClick={() => vm.setTravellers(vm.travellers + 1)}
                >
                  <Plus size={13} />
                </button>
              </div>
              <FieldError name="travellers" form={vm.form} />
            </div>
            <div>
              <label className="field-label" htmlFor="durationDays">
                Duration · days
              </label>
              <input
                id="durationDays"
                type="number"
                min="1"
                max="90"
                className="field-control"
                {...register('durationDays', { valueAsNumber: true })}
                {...describe('durationDays')}
              />
              <FieldError name="durationDays" form={vm.form} />
            </div>
            <div>
              <label className="field-label" htmlFor="departureDate">
                <CalendarDays /> Departure <span className="font-normal">(optional)</span>
              </label>
              <input
                id="departureDate"
                type="date"
                min={vm.today}
                className="field-control"
                {...register('departureDate')}
                {...describe('departureDate')}
              />
              <FieldError name="departureDate" form={vm.form} />
            </div>
          </div>
          <div className="preference-row">
            <div className="min-w-0">
              <fieldset
                className="min-w-0 border-0 p-0"
                aria-describedby={errors.preferences ? 'preferences-error' : undefined}
              >
                <legend className="mb-3 text-xs font-medium text-muted-foreground">
                  What are you looking for?
                </legend>
                <div className="flex flex-wrap gap-2">
                  {vm.preferences.map((preference) => (
                    <button
                      type="button"
                      key={preference}
                      aria-pressed={vm.selectedPreferences.includes(preference)}
                      onClick={() => vm.togglePreference(preference)}
                      className="preference-chip"
                    >
                      {preference === 'Romance' && <Heart size={13} />} {preference}
                    </button>
                  ))}
                </div>
              </fieldset>
              <FieldError name="preferences" form={vm.form} />
            </div>
            <Button type="submit" size="lg" className="shrink-0">
              {vm.isSubmitting ? 'Preparing your escape…' : 'Find our escape'}
              <ArrowRight />
            </Button>
          </div>
        </fieldset>
        {vm.error && (
          <p role="alert" className="field-error mt-4">
            {vm.error}
          </p>
        )}
        <p className="!mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
          <Sparkles size={13} /> Tell us what you love, and we will shortlist places for you.
        </p>
      </form>
    </section>
  );
}
