import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useDependencies } from '@/core/application/dependencies';
import { ServiceError } from '@/core/application/errors';
import { paths } from '@/core/application/routes';
import { countries as featuredCountries } from '@/core/model/catalog';
import {
  currencies,
  maxTravellers,
  preferences,
  type TravelSearchRequest,
} from '@/core/model/travel';
import { localDateString } from '@/core/model/validation';
import { discoveryDefaults, discoverySchema } from '../Models/discovery';
import { startDiscovery } from '../Services/startDiscovery';
const formFields = Object.keys(discoveryDefaults) as (keyof TravelSearchRequest)[];
function submitMessage(error: Error): string {
  if (error instanceof ServiceError) {
    if (error.code === 'validation_failed') {
      const unmatched = Object.entries(error.fieldErrors)
        .filter(([field]) => !formFields.includes(field as keyof TravelSearchRequest))
        .flatMap(([, messages]) => messages);
      return unmatched.length ? unmatched.join(' ') : 'Check the highlighted fields.';
    }
    if (error.status === 429) return 'Too many requests. Wait a minute, then try again.';
    if (error.status === 0) return 'The server is not reachable. Please try again.';
  }
  return `${error.message} Please try again.`;
}
export function useDiscoveryViewModel() {
  const { travel, logger } = useDependencies();
  const navigate = useNavigate();
  const form = useForm<TravelSearchRequest>({
    resolver: zodResolver(discoverySchema),
    defaultValues: discoveryDefaults,
  });
  const country = useWatch({ control: form.control, name: 'country' });
  const selectedPreferences = useWatch({ control: form.control, name: 'preferences' });
  const travellers = useWatch({ control: form.control, name: 'travellers' });
  const countryQuery = useQuery({
    queryKey: ['countries'],
    queryFn: () => travel.listCountries(),
    staleTime: Infinity,
  });
  const countries = countryQuery.data ?? [];
  const mutation = useMutation({
    mutationFn: (request: TravelSearchRequest) => startDiscovery(travel, request),
    onSuccess: ({ jobId }) => {
      void navigate(paths.research(jobId));
    },
    onError: (error) => {
      logger.error('Discovery failed', error);
      if (!(error instanceof ServiceError)) return;
      for (const field of formFields) {
        const messages = error.fieldErrors[field];
        if (messages) form.setError(field, { type: 'server', message: messages.join(' ') });
      }
    },
  });
  function selectCountry(value: string) {
    if (countries.length && !countries.some((c) => c.code === value)) return;
    if (value === country) return;
    form.setValue('country', value, { shouldDirty: true, shouldValidate: true });
    form.setValue('destination', '', { shouldDirty: true });
  }
  function setPreferences(next: string[]) {
    form.setValue('preferences', next, { shouldDirty: true, shouldValidate: true });
  }
  function togglePreference(preference: string) {
    setPreferences(
      selectedPreferences.includes(preference)
        ? selectedPreferences.filter((p) => p !== preference)
        : [...selectedPreferences, preference],
    );
  }
  function setTravellers(next: number) {
    const count = Math.min(maxTravellers, Math.max(1, next));
    form.setValue('travellers', count, { shouldDirty: true });
  }
  function exploreCountry(value: string) {
    selectCountry(value);
    document.getElementById('plan')?.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('country')?.focus({ preventScroll: true });
  }
  return {
    form,
    country,
    countries,
    countriesFailed: countryQuery.isError,
    reloadCountries: () => {
      void countryQuery.refetch();
    },
    featuredCountries,
    currencies,
    preferences,
    selectedPreferences,
    selectCountry,
    exploreCountry,
    togglePreference,
    travellers,
    maxTravellers,
    setTravellers,
    submit: form.handleSubmit((request) => mutation.mutate(request)),
    isSubmitting: mutation.isPending,
    error: mutation.error ? submitMessage(mutation.error) : undefined,
    today: localDateString(),
  };
}
