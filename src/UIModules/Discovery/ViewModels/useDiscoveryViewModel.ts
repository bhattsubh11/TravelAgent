import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useDependencies } from '@/core/application/dependencies';
import { paths } from '@/core/application/routes';
import { countries, destinations } from '@/core/model/catalog';
import type { CountryCode, TravelPreference, TravelSearchRequest } from '@/core/model/travel';
import { preferences } from '@/core/model/travel';
import { localDateString } from '@/core/model/validation';
import { discoveryDefaults, discoverySchema } from '../Models/discovery';
import { startDiscovery } from '../Services/startDiscovery';
export function useDiscoveryViewModel() {
  const { travel, logger } = useDependencies();
  const navigate = useNavigate();
  const form = useForm<TravelSearchRequest>({
    resolver: zodResolver(discoverySchema),
    defaultValues: discoveryDefaults,
  });
  const country = useWatch({ control: form.control, name: 'country' });
  const selectedPreferences = useWatch({ control: form.control, name: 'preferences' });
  const mutation = useMutation({
    mutationFn: (request: TravelSearchRequest) => startDiscovery(travel, request),
    onSuccess: (job) => {
      void navigate(paths.research(job.id));
    },
    onError: (error) => logger.error('Discovery failed', error),
  });
  function selectCountry(value: string) {
    if (!countries.some((c) => c.code === value)) return;
    form.setValue('country', value as CountryCode, { shouldDirty: true });
    form.setValue('destinationId', 'all', { shouldDirty: true, shouldValidate: true });
  }
  function togglePreference(preference: TravelPreference) {
    form.setValue(
      'preferences',
      selectedPreferences.includes(preference)
        ? selectedPreferences.filter((p) => p !== preference)
        : [...selectedPreferences, preference],
      { shouldDirty: true, shouldValidate: true },
    );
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
    destinations: destinations.filter((d) => d.country === country),
    preferences,
    selectedPreferences,
    selectCountry,
    exploreCountry,
    togglePreference,
    submit: form.handleSubmit((request) => mutation.mutate(request)),
    isSubmitting: mutation.isPending,
    error: mutation.error?.message,
    today: localDateString(),
  };
}
