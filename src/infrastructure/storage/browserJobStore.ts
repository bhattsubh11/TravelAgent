import { z } from 'zod';
import type { JobStore } from '@/core/application/contracts';
import type { ResearchJob } from '@/core/model/travel';
import { researchStages } from '@/core/model/travel';
import { persistedRequestSchema } from '@/core/model/validation';
const recordSchema = z.object({
  version: z.literal(1),
  job: z.object({
    id: z.string(),
    request: persistedRequestSchema,
    createdAt: z.number().finite(),
    expiresAt: z.number().finite(),
    status: z.enum(['running', 'completed', 'cancelled']),
    stage: z.enum(researchStages),
    stageIndex: z.number().int().min(0).max(5),
    simulation: z.literal(true),
  }),
});
export class BrowserJobStore implements JobStore {
  constructor(
    private readonly storage: Pick<Storage, 'getItem' | 'setItem'>,
    private readonly now: () => number = Date.now,
  ) {}
  get(id: string): ResearchJob | null {
    let raw: string | null;
    try {
      raw = this.storage.getItem(`coupletravel:job:${id}`);
    } catch {
      throw new Error(
        'Browser storage is unavailable. Enable site storage to resume your research.',
      );
    }
    if (!raw) return null;
    try {
      const result = recordSchema.safeParse(JSON.parse(raw));
      if (!result.success || result.data.job.id !== id || result.data.job.expiresAt <= this.now())
        return null;
      return result.data.job;
    } catch {
      return null;
    }
  }
  save(job: ResearchJob): void {
    try {
      this.storage.setItem(`coupletravel:job:${job.id}`, JSON.stringify({ version: 1, job }));
    } catch {
      throw new Error(
        'Your browser could not save this trip. Free some site storage or enable it, then try again.',
      );
    }
  }
}
