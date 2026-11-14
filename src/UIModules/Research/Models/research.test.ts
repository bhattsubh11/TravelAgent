import { it, expect } from 'vitest';
import { job } from '@/test/fixtures';
import { researchProgress } from './research';
it('maps completed stages to progress percentages', () => {
  expect(researchProgress(job)).toBe(0);
  expect(researchProgress({ ...job, stageIndex: 3 })).toBe(60);
  expect(researchProgress({ ...job, stageIndex: 5 })).toBe(100);
});
