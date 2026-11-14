import { ArrowRight, CalendarDays, Heart, MapPin, Sparkles, Wallet } from 'lucide-react';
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
  return error ? (
    <p id={`${name}-error`} className="field-error" role="alert">
      {error.message}
    </p>
  ) : null;
}
export function SearchForm({ vm }: { vm: ReturnType<typeof useDiscoveryViewModel> }) {
  const {
    register,
    formState: { errors },
  } = vm.form;
  return (
    <section id="plan" className="search-panel scroll-mt-8" aria-labelledby="search-heading">
      <div className="search-heading">
        <div>
          <span className="eyebrow">YOUR NEXT CHAPTER</span>
          <h2 id="search-heading" className="font-display text-3xl">
            A getaway that feels like you.
          </h2>
        </div>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <Heart size={14} /> Made for two
        </span>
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
            </div>
            <div>
              <label className="field-label" htmlFor="destinationId">
                Destination
              </label>
              <select
                id="destinationId"
                className="field-control"
                {...register('destinationId')}
                aria-invalid={!!errors.destinationId}
                aria-describedby={errors.destinationId ? 'destinationId-error' : undefined}
              >
                <option value="all">All destinations</option>
                {vm.destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <FieldError name="destinationId" form={vm.form} />
            </div>
            <div>
              <label className="field-label" htmlFor="budgetInr">
                <Wallet /> Budget for two · INR
              </label>
              <input
                id="budgetInr"
                type="number"
                min="10000"
                max="5000000"
                step="1000"
                className="field-control"
                {...register('budgetInr', { valueAsNumber: true })}
                aria-invalid={!!errors.budgetInr}
                aria-describedby={errors.budgetInr ? 'budgetInr-error' : undefined}
              />
              <FieldError name="budgetInr" form={vm.form} />
            </div>
            <div>
              <label className="field-label" htmlFor="durationDays">
                Duration · days
              </label>
              <input
                id="durationDays"
                type="number"
                min="2"
                max="30"
                className="field-control"
                {...register('durationDays', { valueAsNumber: true })}
                aria-invalid={!!errors.durationDays}
                aria-describedby={errors.durationDays ? 'durationDays-error' : undefined}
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
                aria-invalid={!!errors.departureDate}
                aria-describedby={errors.departureDate ? 'departureDate-error' : undefined}
              />
              <FieldError name="departureDate" form={vm.form} />
            </div>
          </div>
          <div className="preference-row">
            <fieldset
              className="min-w-0 border-0 p-0"
              aria-describedby={errors.preferences ? 'preferences-error' : undefined}
            >
              <legend className="mb-3 text-xs font-medium text-muted-foreground">
                What brings you together?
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
              <FieldError name="preferences" form={vm.form} />
            </fieldset>
            <Button type="submit" size="lg" className="shrink-0">
              {vm.isSubmitting ? 'Preparing your escape…' : 'Find our escape'}
              <ArrowRight />
            </Button>
          </div>
        </fieldset>
        {vm.error && (
          <p role="alert" className="field-error mt-4">
            {vm.error} Please try again.
          </p>
        )}
        <p className="mt-5 flex items-center gap-2 text-[11px] text-muted-foreground">
          <Sparkles size={13} /> A preview of what’s possible. Research and recommendations are
          simulated.
        </p>
      </form>
    </section>
  );
}
