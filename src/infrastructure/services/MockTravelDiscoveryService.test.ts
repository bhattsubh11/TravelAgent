import { describe, it, expect, vi } from 'vitest';
import type { Scheduler, TravelDiscoveryService } from '@/core/application/contracts';
import { researchStages } from '@/core/model/travel';
import { request } from '@/test/fixtures';
import { BrowserJobStore } from '../storage/browserJobStore';
import {
  MockTravelDiscoveryService,
  STAGE_DURATION_MS,
  JOB_TTL_MS,
} from './MockTravelDiscoveryService';
function fixture() {
  let time = 1000;
  let tick: () => void = () => {};
  const stop = vi.fn();
  const scheduler: Scheduler = {
    every: (callback) => {
      tick = callback;
      return stop;
    },
  };
  const store = new BrowserJobStore(localStorage, () => time);
  const service = new MockTravelDiscoveryService(
    store,
    { now: () => time },
    scheduler,
    () => 'fixed-id',
  );
  return {
    service,
    store,
    stop,
    tick: () => tick(),
    advance: (ms: number) => {
      time += ms;
    },
    createAgain: () =>
      new MockTravelDiscoveryService(
        new BrowserJobStore(localStorage, () => time),
        { now: () => time },
        scheduler,
      ),
  };
}
describe('deterministic mock and persistence', () => {
  it('satisfies the service interface and progresses through every stage with an injected clock', async () => {
    const f = fixture();
    const contract: TravelDiscoveryService = f.service;
    const job = await contract.startResearch(request);
    for (let index = 0; index < researchStages.length; index++) {
      const current = await contract.getResearchStatus(job.id);
      expect(current?.stage).toBe(researchStages[index]);
      f.advance(STAGE_DURATION_MS);
    }
    expect((await contract.getResearchStatus(job.id))?.status).toBe('completed');
    expect(await contract.getRankedResults(job.id)).toHaveLength(10);
  });
  it('reconstructs jobs and progression after a simulated refresh', async () => {
    const f = fixture();
    await f.service.startResearch(request);
    f.advance(STAGE_DURATION_MS * 3);
    const recreated = f.createAgain();
    expect((await recreated.getResearchStatus('fixed-id'))?.stageIndex).toBe(3);
    f.advance(STAGE_DURATION_MS * 2);
    expect(await recreated.getRankedResults('fixed-id')).toEqual(
      await f.service.getRankedResults('fixed-id'),
    );
  });
  it('does not resume cancellation after refresh or clock advancement', async () => {
    const f = fixture();
    await f.service.startResearch(request);
    await f.service.cancelResearch('fixed-id');
    f.advance(STAGE_DURATION_MS * 10);
    expect((await f.createAgain().getResearchStatus('fixed-id'))?.status).toBe('cancelled');
    await expect(f.service.getRankedResults('fixed-id')).rejects.toThrow('Complete your research');
  });
  it('handles missing, corrupt, malformed, mismatched, and expired persisted state', async () => {
    const f = fixture();
    expect(await f.service.getResearchStatus('missing')).toBeNull();
    localStorage.setItem('coupletravel:job:broken', '{');
    expect(f.store.get('broken')).toBeNull();
    localStorage.setItem(
      'coupletravel:job:bad',
      JSON.stringify({ version: 1, job: { id: 'bad' } }),
    );
    expect(f.store.get('bad')).toBeNull();
    const job = await f.service.startResearch(request);
    localStorage.setItem('coupletravel:job:other', JSON.stringify({ version: 1, job }));
    expect(f.store.get('other')).toBeNull();
    f.advance(JOB_TTL_MS);
    expect(await f.service.getResearchStatus(job.id)).toBeNull();
  });
  it('surfaces browser storage write failures', () => {
    const store = new BrowserJobStore({
      getItem: () => null,
      setItem: () => {
        throw new Error('Quota exceeded');
      },
    });
    const service = new MockTravelDiscoveryService(
      store,
      { now: () => 0 },
      { every: () => () => {} },
      () => 'id',
    );
    return expect(service.startResearch(request)).rejects.toThrow('could not save');
  });
  it('pushes updates through the abstract observer and stops on completion', async () => {
    const f = fixture();
    await f.service.startResearch(request);
    const updates = vi.fn();
    const errors = vi.fn();
    f.service.subscribe('fixed-id', updates, errors);
    f.advance(STAGE_DURATION_MS * 5);
    f.tick();
    await Promise.resolve();
    await Promise.resolve();
    expect(updates).toHaveBeenCalledWith(expect.objectContaining({ status: 'completed' }));
    expect(f.stop).toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
  });
  it('unsubscribe suppresses queued delivery', async () => {
    const f = fixture();
    await f.service.startResearch(request);
    const updates = vi.fn();
    const unsubscribe = f.service.subscribe('fixed-id', updates, vi.fn());
    f.tick();
    unsubscribe();
    await Promise.resolve();
    expect(updates).not.toHaveBeenCalled();
    expect(f.stop).toHaveBeenCalled();
  });
  it('rejects invalid requests at the service boundary', async () => {
    const f = fixture();
    await expect(f.service.startResearch({ ...request, destinationId: 'th-1' })).rejects.toThrow();
  });
  it('scopes sample destinations to a selected country and destination', async () => {
    const f = fixture();
    await f.service.startResearch({ ...request, country: 'JP', destinationId: 'jp-1' });
    f.advance(STAGE_DURATION_MS * 5);
    const results = await f.service.getRankedResults('fixed-id');
    expect(results).toHaveLength(1);
    expect(results[0]?.destination.country).toBe('JP');
    expect(
      results.every((result) => result.fictional && result.sources.every((s) => !s.verified)),
    ).toBe(true);
  });
});
