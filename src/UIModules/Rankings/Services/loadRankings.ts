import type { TravelDiscoveryService } from '@/core/application/contracts';
export async function loadRankings(service: TravelDiscoveryService, id: string) {
  const job = await service.getResearchStatus(id);
  if (!job || job.status !== 'Completed') return { job, results: null };
  return { job, results: await service.getRankedResults(id) };
}
