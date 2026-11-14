import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useDependencies } from '@/core/application/dependencies';
import { paths } from '@/core/application/routes';
import { countries } from '@/core/model/catalog';
import { researchStages } from '@/core/model/travel';
import { cancelResearch, loadResearch, observeResearch } from '../Services/researchUseCases';
import { researchDescriptions, researchProgress } from '../Models/research';
export function useResearchViewModel() {
  const { jobId = '' } = useParams();
  const { travel, researchUpdates, logger } = useDependencies();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [streamError, setStreamError] = useState<Error | null>(null);
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);
  const query = useQuery({
    queryKey: ['research', jobId],
    queryFn: () => loadResearch(travel, jobId),
    retry: false,
  });
  const cancellation = useMutation({
    mutationFn: () => cancelResearch(travel, jobId),
    onSuccess: (job) => client.setQueryData(['research', jobId], job),
    onError: (error) => logger.error('Cancellation failed', error),
  });
  const status = query.data?.status;
  useEffect(() => {
    if (status !== 'running') return;
    return observeResearch(
      researchUpdates,
      jobId,
      (job) => client.setQueryData(['research', jobId], job),
      (error) => {
        setStreamError(error);
        logger.error('Research updates failed', error);
      },
    );
  }, [researchUpdates, jobId, client, logger, status, subscriptionVersion]);
  useEffect(() => {
    if (status === 'completed') void navigate(paths.rankings(jobId), { replace: true });
  }, [status, jobId, navigate]);
  function retry() {
    setStreamError(null);
    cancellation.reset();
    setSubscriptionVersion((v) => v + 1);
    void query.refetch();
  }
  const job = query.data;
  return {
    job,
    isLoading: query.isPending,
    error: query.error?.message ?? streamError?.message ?? cancellation.error?.message,
    retry,
    cancel: () => cancellation.mutate(),
    isCancelling: cancellation.isPending,
    progress: job ? researchProgress(job) : 0,
    stages: researchStages,
    description: researchDescriptions[job?.stageIndex ?? 0],
    countryName: countries.find((c) => c.code === job?.request.country)?.name ?? 'your destination',
    resultsUrl: paths.rankings(jobId),
  };
}
