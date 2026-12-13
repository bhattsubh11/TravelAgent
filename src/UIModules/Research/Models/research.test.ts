import { describe, it, expect } from 'vitest';
import { job } from '@/test/fixtures';
import { failureMessage, researchProgress, stageItems } from './research';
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
  it('shows the wait step only for a job that waits or waited for a collection', () => {
    expect(stageItems(job).map((i) => i.status)).not.toContain('WaitingForCollection');
    const waiting = { ...job, status: 'WaitingForCollection' as const };
    expect(stageItems(waiting)[2]).toMatchObject({
      status: 'WaitingForCollection',
      state: 'active',
    });
    expect(researchProgress(waiting)).toBe(researchProgress(job));
    const after = stageItems({
      ...job,
      status: 'CollectingSources',
      stages: [{ status: 'WaitingForCollection', at: '2027-01-01T10:00:02.000Z', attempt: 1 }],
    });
    expect(after[2]).toMatchObject({ status: 'WaitingForCollection', state: 'done' });
  });
  it('gives a clear message when a country cannot be collected', () => {
    for (const code of ['search_budget', 'new_country_limit', 'collection_failed'])
      expect(failureMessage(code)).not.toBe(failureMessage('unknown'));
  });
  it('ignores stage times from an earlier attempt', () => {
    const items = stageItems({ ...job, attempt: 2 });
    expect(items[1]?.at).toBeUndefined();
  });
});
