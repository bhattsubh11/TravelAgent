import type {
  CountryInfo,
  ResearchJob,
  ResearchResults,
  TravelSearchRequest,
} from '../model/travel';
export interface StartResearchResult {
  jobId: string;
}
export interface TravelDiscoveryService {
  listCountries(): Promise<CountryInfo[]>;
  startResearch(request: TravelSearchRequest): Promise<StartResearchResult>;
  getResearchStatus(jobId: string): Promise<ResearchJob | null>;
  /** `null` means the results are not ready yet. */
  getRankedResults(jobId: string): Promise<ResearchResults | null>;
  /** Returns the job as the server has it after the request. `null` means the job does not exist. */
  cancelResearch(jobId: string): Promise<ResearchJob | null>;
}
/** An update failed for a short time, and the next attempt is planned. */
export interface UpdateRetry {
  delayMs: number;
  rateLimited: boolean;
}
export interface ResearchUpdates {
  subscribe(
    jobId: string,
    onUpdate: (job: ResearchJob) => void,
    onError: (error: Error) => void,
    onRetry?: (retry: UpdateRetry) => void,
  ): () => void;
}
export interface Logger {
  error(message: string, error: unknown): void;
}
