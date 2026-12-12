import type {
  ResearchUpdates,
  TravelDiscoveryService,
  UpdateRetry,
} from '@/core/application/contracts';
import type { ResearchJob } from '@/core/model/travel';
export const loadResearch = (service: TravelDiscoveryService, id: string) =>
  service.getResearchStatus(id);
export const cancelResearch = (service: TravelDiscoveryService, id: string) =>
  service.cancelResearch(id);
export const observeResearch = (
  updates: ResearchUpdates,
  id: string,
  onUpdate: (job: ResearchJob) => void,
  onError: (error: Error) => void,
  onRetry: (retry: UpdateRetry) => void,
) => updates.subscribe(id, onUpdate, onError, onRetry);
