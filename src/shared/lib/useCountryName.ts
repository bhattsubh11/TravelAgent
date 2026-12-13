import { useQuery } from '@tanstack/react-query';
import { useDependencies } from '@/core/application/dependencies';
/** The name of a country from the middle-tier list. It shares the query of the search form. */
export function useCountryName(code: string | undefined) {
  const { travel } = useDependencies();
  const { data } = useQuery({ queryKey: ['countries'], queryFn: () => travel.listCountries() });
  return data?.find((c) => c.code === code)?.name;
}
