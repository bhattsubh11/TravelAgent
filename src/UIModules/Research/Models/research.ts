import type { UpdateRetry } from '@/core/application/contracts';
import { progressStatuses, type JobStatus, type ResearchJob } from '@/core/model/travel';
export const statusLabels: Record<JobStatus, string> = {
  Queued: 'Waiting to start',
  PreparingResearch: 'Preparing research',
  DiscoveringDestinations: 'Discovering destinations',
  CollectingSources: 'Collecting travel articles and vlogs',
  EvaluatingSources: 'Evaluating source relevance',
  RankingDestinations: 'Ranking destinations',
  Completed: 'Completed',
  Failed: 'Failed',
  Cancelled: 'Cancelled',
};
export const statusDescriptions: Record<JobStatus, string> = {
  Queued: 'Your research is in the queue.',
  PreparingResearch: 'Setting the scene for your next chapter.',
  DiscoveringDestinations: 'Looking for places that fit the two of you.',
  CollectingSources: 'Gathering guides and travel stories.',
  EvaluatingSources: 'Checking the sources for relevance.',
  RankingDestinations: 'Scoring the destinations.',
  Completed: 'Your shortlist is ready.',
  Failed: 'The research could not finish.',
  Cancelled: 'The research was cancelled.',
};
const progressIndex = (status: JobStatus) =>
  (progressStatuses as readonly JobStatus[]).indexOf(status);
export function researchProgress(job: ResearchJob) {
  return Math.round((Math.max(0, progressIndex(job.status)) / (progressStatuses.length - 1)) * 100);
}
export interface StageItem {
  status: JobStatus;
  label: string;
  state: 'done' | 'active' | 'waiting';
  at: string | undefined;
}
/** One row for each status on the normal path, with the time it happened in this attempt. */
export function stageItems(job: ResearchJob): StageItem[] {
  const current = progressIndex(job.status);
  return progressStatuses.map((status, index) => {
    const done = index < current || (index === current && status === 'Completed');
    const state = done ? 'done' : index === current ? 'active' : 'waiting';
    // A retry starts again, so ignore times from earlier attempts. Queued happens only once.
    const entry = job.stages
      .filter((s) => s.status === status && (status === 'Queued' || s.attempt === job.attempt))
      .at(-1);
    return {
      status,
      label: statusLabels[status],
      state,
      at: state === 'waiting' ? undefined : entry?.at,
    };
  });
}
const failureMessages: Record<string, string> = {
  research_failed: 'Something went wrong while we researched your escape.',
  job_timeout: 'The research took too long and was stopped.',
  attempt_limit: 'We tried several times and could not finish the research.',
  no_supported_destinations: 'We could not find a destination for this search.',
  downstream_unavailable: 'A service we depend on was not available.',
  operation_timeout: 'A service took too long to answer.',
  too_little_content:
    'We do not have enough information for this search yet. Try another country, or leave the destination empty.',
  request_rejected:
    'We can only research travel. Please change the destination, origin, or preferences and search again. Links and symbols are not allowed.',
};
/** A clear message for the `errorCode` of a failed job. */
export function failureMessage(errorCode: string | null) {
  return failureMessages[errorCode ?? ''] ?? 'The research could not finish.';
}
export function retryMessage({ delayMs, rateLimited }: UpdateRetry) {
  const seconds = Math.ceil(delayMs / 1000);
  const reason = rateLimited ? 'Too many requests.' : 'The server did not answer.';
  return `${reason} Trying again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`;
}
