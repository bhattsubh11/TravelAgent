import { describe, it, expect } from 'vitest';
import { job } from '@/test/fixtures';
import { researchProgress, stageItems } from './research';
describe('research progress model', () => {
  it('maps statuses to progress percentages', () => {
    expect(researchProgress({ ...job, status: 'Queued' })).toBe(0);
    expect(researchProgress({ ...job, status: 'CollectingSources' })).toBe(50);
    expect(researchProgress({ ...job, status: 'Completed' })).toBe(100);
  });
  it('marks done, active, and waiting stages with their times', () => {
    const items = stageItems(job);
    expect(items.map((i) => i.state).slice(0, 3)).toEqual(['done', 'active', 'waiting']);
    expect(items[0]?.at).toBe('2027-01-01T10:00:00.000Z');
    expect(items[1]?.at).toBe('2027-01-01T10:00:01.000Z');
    expect(items[2]?.at).toBeUndefined();
  });
  it('ignores stage times from an earlier attempt', () => {
    const items = stageItems({ ...job, attempt: 2 });
    expect(items[1]?.at).toBeUndefined();
  });
});
