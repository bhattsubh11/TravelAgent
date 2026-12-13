import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useDependencies } from '@/core/application/dependencies';
import { userMessage } from '@/core/application/errors';
import { paths } from '@/core/application/routes';
import { useCountryName } from '@/shared/lib/useCountryName';
import { countries } from '@/core/model/catalog';
import { loadRankings } from '../Services/loadRankings';
import {
  isMockResult,
  rankingSortOptions,
  selectRankings,
  type RankingSort,
} from '../Models/rankings';
/** A bundled picture for countries without their own image. */
const fallbackImage = '/images/resort-sunset.png';
export function useRankingsViewModel() {
  const { jobId = '' } = useParams();
  const { travel } = useDependencies();
  const [sort, setSort] = useState<RankingSort>('relevance');
  const [withinBudget, setWithinBudget] = useState(false);
  const query = useQuery({
    queryKey: ['rankings', jobId],
    queryFn: () => loadRankings(travel, jobId),
    retry: false,
  });
  const job = query.data?.job;
  const data = query.data?.results;
  const allResults = data?.destinations ?? [];
  const country = countries.find((c) => c.code === job?.request.country);
  const countryName = useCountryName(job?.request.country);
  return {
    job,
    hasResults: !!data,
    results: selectRankings(allResults, sort, withinBudget && job ? job.request.budget : null),
    total: allResults.length,
    warnings: data?.warnings ?? [],
    isMock: data ? isMockResult(data) : false,
    isLoading: query.isPending,
    error: query.error ? userMessage(query.error) : undefined,
    retry: () => {
      void query.refetch();
    },
    sort,
    sortOptions: rankingSortOptions,
    setSort: (value: string) => {
      if (rankingSortOptions.some((o) => o.value === value)) setSort(value as RankingSort);
    },
    withinBudget,
    setWithinBudget,
    countryName: countryName ?? job?.request.country ?? '',
    image: country?.image ?? fallbackImage,
    imageCredit: country?.imageCredit,
    imageCreditUrl: country?.imageCreditUrl,
    researchUrl: paths.research(jobId),
  };
}
