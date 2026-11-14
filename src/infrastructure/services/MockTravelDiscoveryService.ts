import type {
  Clock,
  JobStore,
  ResearchUpdates,
  Scheduler,
  TravelDiscoveryService,
} from '@/core/application/contracts';
import { researchStages } from '@/core/model/travel';
import type { ResearchJob, TravelSearchRequest } from '@/core/model/travel';
import { travelSearchSchema } from '@/core/model/validation';
import { sampleRankings } from './sampleRankings';
export const STAGE_DURATION_MS = 1800;
export const JOB_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export class MockTravelDiscoveryService implements TravelDiscoveryService, ResearchUpdates {
  constructor(
    private readonly store: JobStore,
    private readonly clock: Clock,
    private readonly scheduler: Scheduler,
    private readonly createId: () => string = () => crypto.randomUUID(),
  ) {}
  async startResearch(input: TravelSearchRequest): Promise<ResearchJob> {
    const request = travelSearchSchema.parse(input);
    const createdAt = this.clock.now();
    const job: ResearchJob = {
      id: this.createId(),
      request,
      createdAt,
      expiresAt: createdAt + JOB_TTL_MS,
      status: 'running',
      stage: researchStages[0],
      stageIndex: 0,
      simulation: true,
    };
    this.store.save(job);
    return job;
  }
  async getResearchStatus(id: string): Promise<ResearchJob | null> {
    const job = this.store.get(id);
    if (!job || job.expiresAt <= this.clock.now()) return null;
    if (job.status !== 'running') return job;
    const stageIndex = Math.max(
      0,
      Math.min(5, Math.floor((this.clock.now() - job.createdAt) / STAGE_DURATION_MS)),
    );
    const updated: ResearchJob = {
      ...job,
      stageIndex,
      stage: researchStages[stageIndex] ?? researchStages[0],
      status: stageIndex === 5 ? 'completed' : 'running',
    };
    this.store.save(updated);
    return updated;
  }
  async getRankedResults(id: string) {
    const job = await this.getResearchStatus(id);
    if (!job) throw new Error('This research session is missing or expired. Start a new search.');
    if (job.status !== 'completed')
      throw new Error('Complete your research before viewing recommendations.');
    return sampleRankings(job.request);
  }
  async cancelResearch(id: string): Promise<ResearchJob> {
    const job = await this.getResearchStatus(id);
    if (!job) throw new Error('This research session is missing or expired.');
    if (job.status === 'completed') return job;
    const cancelled: ResearchJob = { ...job, status: 'cancelled' };
    this.store.save(cancelled);
    return cancelled;
  }
  subscribe(
    id: string,
    onUpdate: (job: ResearchJob) => void,
    onError: (error: Error) => void,
  ): () => void {
    let active = true;
    let busy = false;
    const stop = this.scheduler.every(() => {
      if (!active || busy) return;
      busy = true;
      void this.getResearchStatus(id)
        .then((job) => {
          if (!active) return;
          if (!job) throw new Error('This research session has expired. Start a new search.');
          onUpdate(job);
          if (job.status !== 'running') {
            active = false;
            stop();
          }
        })
        .catch((error: unknown) => {
          if (active) {
            active = false;
            stop();
            onError(error instanceof Error ? error : new Error('Unable to update research.'));
          }
        })
        .finally(() => {
          busy = false;
        });
    }, 400);
    return () => {
      active = false;
      stop();
    };
  }
}
