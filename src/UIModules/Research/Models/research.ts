import type { ResearchJob } from '@/core/model/travel';
export const researchDescriptions = [
  'Setting the scene for your next chapter.',
  'Exploring the sample destination collection.',
  'Demonstrating where guides and travel stories would be gathered.',
  'Demonstrating an evidence review, without live research.',
  'Preparing fictional scores and cost estimates.',
  'Your sample shortlist is ready.',
];
export function researchProgress(job: ResearchJob) {
  return Math.round((job.stageIndex / 5) * 100);
}
