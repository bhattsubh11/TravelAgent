import type { DestinationRankingResult, ResearchJob, TravelSearchRequest } from '../model/travel';
export interface TravelDiscoveryService {
  startResearch(request: TravelSearchRequest): Promise<ResearchJob>;
  getResearchStatus(jobId: string): Promise<ResearchJob | null>;
  getRankedResults(jobId: string): Promise<DestinationRankingResult[]>;
  cancelResearch(jobId: string): Promise<ResearchJob>;
}
export interface ResearchUpdates {
  subscribe(
    jobId: string,
    onUpdate: (job: ResearchJob) => void,
    onError: (error: Error) => void,
  ): () => void;
}
export interface Logger {
  error(message: string, error: unknown): void;
}
export interface JobStore {
  get(id: string): ResearchJob | null;
  save(job: ResearchJob): void;
}
export interface Clock {
  now(): number;
}
export interface Scheduler {
  every(callback: () => void, milliseconds: number): () => void;
}
