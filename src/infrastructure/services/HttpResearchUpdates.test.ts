import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceError } from '@/core/application/errors';
import type { ResearchJob } from '@/core/model/travel';
import { job } from '@/test/fixtures';
import { ApiError } from '../api/httpClient';
import { HttpResearchUpdates, MAX_FAILURES, MAX_POLL_DELAY_MS } from './HttpResearchUpdates';
type Step = ResearchJob | null | Error;
function setup(...steps: Step[]) {
  const getResearchStatus = vi.fn(async () => {
    const step = steps.length > 1 ? steps.shift()! : steps[0]!;
    if (step instanceof Error) throw step;
    return step;
  });
  const onUpdate = vi.fn();
  const onError = vi.fn();
  const onRetry = vi.fn();
  const stop = new HttpResearchUpdates({ getResearchStatus }).subscribe(
    'job',
    onUpdate,
    onError,
    onRetry,
  );
  return { getResearchStatus, onUpdate, onError, onRetry, stop };
}
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const busy = new ApiError({ status: 429, code: 'rate_limited' });
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
describe('HttpResearchUpdates', () => {
  it('polls every two seconds and stops at a final status', async () => {
    const f = setup({ ...job, status: 'CollectingSources' }, { ...job, status: 'Completed' });
    await tick(1999);
    expect(f.getResearchStatus).not.toHaveBeenCalled();
    await tick(1);
    await tick(2000);
    await tick(10_000);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(2);
    expect(f.onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'Completed' }));
    expect(f.onError).not.toHaveBeenCalled();
  });
  it('doubles the delay on 429 and returns to two seconds after success', async () => {
    const f = setup(busy, busy, job);
    await tick(2000);
    await tick(3999);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(1);
    await tick(1);
    await tick(7999);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(2);
    await tick(1);
    expect(f.onUpdate).toHaveBeenCalledTimes(1);
    await tick(2000);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(4);
    f.stop();
  });
  it('reports each planned retry', async () => {
    const f = setup(busy, new ServiceError('offline', 0, 'network_error'), job);
    await tick(2000);
    expect(f.onRetry).toHaveBeenLastCalledWith({ delayMs: 4000, rateLimited: true });
    await tick(4000);
    expect(f.onRetry).toHaveBeenLastCalledWith({ delayMs: 8000, rateLimited: false });
    f.stop();
  });
  it('waits for Retry-After when it is longer than the backoff', async () => {
    const f = setup(new ApiError({ status: 429, code: 'rate_limited', retryAfterMs: 9000 }), job);
    await tick(2000);
    await tick(8999);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(1);
    await tick(1);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(2);
    f.stop();
  });
  it('gives up after repeated network failures', async () => {
    const f = setup(new ServiceError('offline', 0, 'network_error'));
    for (let i = 0; i < MAX_FAILURES; i++) await tick(MAX_POLL_DELAY_MS);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(MAX_FAILURES);
    expect(f.onError).toHaveBeenCalledTimes(1);
  });
  it.each([
    ['a client error', new ServiceError('bad', 400, 'bad')],
    ['a removed job', null],
  ])('stops at once for %s', async (_name, step) => {
    const f = setup(step);
    await tick(2000);
    await tick(10_000);
    expect(f.getResearchStatus).toHaveBeenCalledTimes(1);
    expect(f.onError).toHaveBeenCalledTimes(1);
  });
  it('does not poll or report after unsubscribe', async () => {
    const f = setup(job);
    f.stop();
    await tick(10_000);
    expect(f.getResearchStatus).not.toHaveBeenCalled();
  });
  it('ignores a response that arrives after unsubscribe', async () => {
    const f = setup(job);
    await vi.advanceTimersToNextTimerAsync();
    f.onUpdate.mockClear();
    vi.advanceTimersByTime(2000);
    f.stop();
    await tick(5000);
    expect(f.onUpdate).not.toHaveBeenCalled();
  });
});
