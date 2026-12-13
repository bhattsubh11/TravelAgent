import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { useDependencies } from '@/core/application/dependencies';
import { userMessage } from '@/core/application/errors';
import { paths } from '@/core/application/routes';
import { useCountryName } from '@/shared/lib/useCountryName';
import { isTerminalStatus } from '@/core/model/travel';
import { cancelResearch, loadResearch, observeResearch } from '../Services/researchUseCases';
import {
  failureMessage,
  researchProgress,
  retryMessage,
  stageItems,
  statusDescriptions,
} from '../Models/research';
export function useResearchViewModel() {
  const { jobId = '' } = useParams();
  const { travel, researchUpdates, logger } = useDependencies();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [streamError, setStreamError] = useState<Error | null>(null);
  const [subscriptionVersion, setSubscriptionVersion] = useState(0);
  const [retryNotice, setRetryNotice] = useState<string>();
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
  const job = query.data;
  const countryName = useCountryName(job?.request.country);
  const status = job?.status;
  // A boolean, so a status change does not restart the subscription and its delay.
  // Polling also stops while a cancel request is in progress.
  const running = !!status && !isTerminalStatus(status) && !cancellation.isPending;
  useEffect(() => {
    if (!running) return;
    return observeResearch(
      researchUpdates,
      jobId,
      (next) => {
        setRetryNotice(undefined);
        client.setQueryData(['research', jobId], next);
      },
      (error) => {
        setStreamError(error);
        logger.error('Research updates failed', error);
      },
      (next) => setRetryNotice(retryMessage(next)),
    );
  }, [researchUpdates, jobId, client, logger, running, subscriptionVersion]);
  useEffect(() => {
    if (status === 'Completed') void navigate(paths.rankings(jobId), { replace: true });
  }, [status, jobId, navigate]);
  function retry() {
    setStreamError(null);
    setRetryNotice(undefined);
    cancellation.reset();
    setSubscriptionVersion((v) => v + 1);
    void query.refetch();
  }
  const loadError = query.error ?? streamError;
  return {
    job,
    isLoading: query.isPending,
    error: loadError ? userMessage(loadError) : undefined,
    cancelError: cancellation.error ? userMessage(cancellation.error) : undefined,
    retry,
    cancel: () => {
      setRetryNotice(undefined);
      cancellation.mutate();
    },
    retryNotice,
    failure: job?.status === 'Failed' ? failureMessage(job.errorCode) : undefined,
    isCancelling: cancellation.isPending,
    progress: job ? researchProgress(job) : 0,
    stages: job ? stageItems(job) : [],
    description: job ? statusDescriptions[job.status] : '',
    countryName: countryName ?? 'your destination',
    isCollecting: status === 'WaitingForCollection',
    resultsUrl: paths.rankings(jobId),
  };
}
