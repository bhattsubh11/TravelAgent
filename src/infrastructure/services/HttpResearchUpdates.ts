import type {
  ResearchUpdates,
  TravelDiscoveryService,
  UpdateRetry,
} from '@/core/application/contracts';
import { ServiceError } from '@/core/application/errors';
import { isTerminalStatus, type ResearchJob } from '@/core/model/travel';
import { ApiError } from '../api/httpClient';
export const POLL_INTERVAL_MS = 1000;
export const MAX_POLL_DELAY_MS = 30_000;
/** About 2.5 minutes of failures with the delays above. Then the user decides. */
export const MAX_FAILURES = 8;
const isTransient = (error: unknown) =>
  error instanceof ServiceError &&
  (error.status === 0 || error.status === 429 || error.status >= 500);
/**
 * Polls the job status. The next request starts only after the previous one ends.
 * The Gateway allows 60 requests each minute, so a long job can get `429`. The delay then grows.
 */
export class HttpResearchUpdates implements ResearchUpdates {
  constructor(private readonly service: Pick<TravelDiscoveryService, 'getResearchStatus'>) {}
  subscribe(
    jobId: string,
    onUpdate: (job: ResearchJob) => void,
    onError: (error: Error) => void,
    onRetry?: (retry: UpdateRetry) => void,
  ): () => void {
    let active = true;
    let failures = 0;
    let delay = POLL_INTERVAL_MS;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => void poll(), delay);
    };
    const fail = (error: unknown) => {
      active = false;
      onError(error instanceof Error ? error : new Error('Unable to update research.'));
    };
    const poll = async () => {
      let job: ResearchJob | null;
      try {
        job = await this.service.getResearchStatus(jobId);
      } catch (error) {
        if (!active) return;
        failures += 1;
        if (!isTransient(error) || failures >= MAX_FAILURES) return fail(error);
        const retryAfter = error instanceof ApiError ? (error.retryAfterMs ?? 0) : 0;
        delay = Math.max(retryAfter, Math.min(delay * 2, MAX_POLL_DELAY_MS));
        onRetry?.({
          delayMs: delay,
          rateLimited: error instanceof ServiceError && error.status === 429,
        });
        schedule();
        return;
      }
      if (!active) return;
      if (!job) return fail(new ServiceError('This research job no longer exists.', 404, 'gone'));
      failures = 0;
      delay = POLL_INTERVAL_MS;
      onUpdate(job);
      if (isTerminalStatus(job.status)) active = false;
      else if (active) schedule();
    };
    schedule();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }
}
