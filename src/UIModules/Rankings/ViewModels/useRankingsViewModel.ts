import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { useDependencies } from '@/core/application/dependencies';
import { paths } from '@/core/application/routes';
import { countries } from '@/core/model/catalog';
import { loadRankings } from '../Services/loadRankings';
import { rankingSortOptions, selectRankings, type RankingSort } from '../Models/rankings';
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
  const allResults = query.data?.results ?? [];
  return {
    job,
    results: selectRankings(allResults, sort, withinBudget && job ? job.request.budgetInr : null),
    total: allResults.length,
    isLoading: query.isPending,
    error: query.error?.message,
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
    countryName: countries.find((c) => c.code === job?.request.country)?.name,
    researchUrl: paths.research(jobId),
  };
}
