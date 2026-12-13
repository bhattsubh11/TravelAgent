import { describe, expect, it, vi } from 'vitest';
import { ServiceError } from '@/core/application/errors';
import { request, resultsPayload } from '@/test/fixtures';
import { createHttpClient } from '../api/httpClient';
import { HttpTravelDiscoveryService } from './HttpTravelDiscoveryService';
const accepted = () =>
  new Response(JSON.stringify({ jobId: 'job-1' }), {
    status: 202,
    headers: { 'Content-Type': 'application/json' },
  });
function setup(...responses: (() => Response)[]) {
  const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.resolve(responses.shift()!()));
  let keys = 0;
  const service = new HttpTravelDiscoveryService(
    createHttpClient({ baseUrl: 'http://gateway.test', fetch }),
    () => `key-${++keys}`,
  );
  const sent = (index: number) => {
    const [url, init] = fetch.mock.calls[index]!;
    return { url, init: init!, headers: init!.headers as Record<string, string> };
  };
  return { service, sent };
}
describe('HttpTravelDiscoveryService', () => {
  it('lists countries from the Gateway', async () => {
    const countries = [{ code: 'ID', name: 'Indonesia' }];
    const { service, sent } = setup(() => new Response(JSON.stringify(countries)));
    await expect(service.listCountries()).resolves.toEqual(countries);
    expect(sent(0).url).toBe('http://gateway.test/api/v1/countries');
  });
  it('posts the contract body without empty optional fields', async () => {
    const { service, sent } = setup(accepted);
    await expect(service.startResearch(request)).resolves.toEqual({ jobId: 'job-1' });
    expect(sent(0).url).toBe('http://gateway.test/api/v1/research/jobs');
    expect(sent(0).init.method).toBe('POST');
    expect(sent(0).headers['Idempotency-Key']).toBe('key-1');
    expect(JSON.parse(sent(0).init.body as string)).toEqual({
      country: 'ID',
      budget: 150000,
      currency: 'INR',
      durationDays: 6,
      travellers: 1,
      preferences: ['Romance', 'Nature'],
    });
  });
  it('reuses the key when the same request is retried, then makes a new one after success', async () => {
    const failed = () => new Response(null, { status: 503 });
    const { service, sent } = setup(failed, accepted, accepted);
    await expect(service.startResearch(request)).rejects.toBeInstanceOf(ServiceError);
    await service.startResearch(request);
    await service.startResearch(request);
    expect([0, 1, 2].map((i) => sent(i).headers['Idempotency-Key'])).toEqual([
      'key-1',
      'key-1',
      'key-2',
    ]);
  });
  it('uses a new key when the retried request changed', async () => {
    const failed = () => new Response(null, { status: 400 });
    const { service, sent } = setup(failed, accepted);
    await expect(service.startResearch(request)).rejects.toThrow();
    await service.startResearch({ ...request, budget: 2000 });
    expect(sent(1).headers['Idempotency-Key']).toBe('key-2');
  });
  it('reads a job view and maps numbers and empty fields', async () => {
    const view = {
      jobId: 'job-1',
      request: {
        country: 'ID',
        destination: null,
        budget: '2500',
        currency: 'USD',
        durationDays: '7',
        origin: null,
        departureDate: null,
        preferences: ['food'],
      },
      status: 'CollectingSources',
      createdAt: '2027-01-01T10:00:00Z',
      updatedAt: '2027-01-01T10:00:03Z',
      correlationId: 'c-1',
      attempt: '1',
      errorCode: null,
      stages: [{ status: 'Queued', at: '2027-01-01T10:00:00Z', attempt: '0' }],
    };
    const { service, sent } = setup(() => new Response(JSON.stringify(view)));
    const job = await service.getResearchStatus('job-1');
    expect(sent(0).url).toBe('http://gateway.test/api/v1/research/jobs/job-1');
    expect(job).toMatchObject({
      id: 'job-1',
      status: 'CollectingSources',
      attempt: 1,
      request: { budget: 2500, durationDays: 7, destination: undefined },
      stages: [{ status: 'Queued', attempt: 0 }],
    });
  });
  it('returns null for an unknown job and throws for other errors', async () => {
    const { service } = setup(
      () => new Response(null, { status: 404 }),
      () => new Response(null, { status: 429 }),
    );
    await expect(service.getResearchStatus('missing')).resolves.toBeNull();
    await expect(service.getResearchStatus('busy')).rejects.toMatchObject({ status: 429 });
  });
  it('maps a real results payload', async () => {
    const { service, sent } = setup(() => new Response(JSON.stringify(resultsPayload)));
    const data = await service.getRankedResults('job-1');
    expect(sent(0).url).toBe('http://gateway.test/api/v1/research/jobs/job-1/results');
    expect(data?.isMock).toBe(true);
    expect(data?.destinations).toHaveLength(4);
    expect(data?.destinations[0]).toMatchObject({
      rank: 1,
      name: 'Ubud',
      estimatedCost: 1625,
      currency: 'USD',
      score: 87.75,
      components: { season: 0.9 },
    });
    expect(data?.destinations[0]?.evidence[0]).toMatchObject({ isMock: true, relevanceScore: 71 });
  });
  it('treats 409 on results as not ready and throws other errors', async () => {
    const { service } = setup(
      () => new Response(JSON.stringify({ title: 'job_conflict' }), { status: 409 }),
      () => new Response(null, { status: 404 }),
    );
    await expect(service.getRankedResults('job-1')).resolves.toBeNull();
    await expect(service.getRankedResults('job-1')).rejects.toMatchObject({ status: 404 });
  });
  const view = (status: string) => () =>
    new Response(
      JSON.stringify({
        jobId: 'job-1',
        request: { country: 'ID', budget: 1, currency: 'USD', durationDays: 1, preferences: ['a'] },
        status,
        createdAt: '2027-01-01T10:00:00Z',
        updatedAt: '2027-01-01T10:00:00Z',
        correlationId: 'c',
        attempt: 1,
        errorCode: null,
        stages: [],
      }),
    );
  it('cancels with 204 and reads the cancelled job', async () => {
    const { service, sent } = setup(() => new Response(null, { status: 204 }), view('Cancelled'));
    await expect(service.cancelResearch('job-1')).resolves.toMatchObject({ status: 'Cancelled' });
    expect(sent(0).url).toBe('http://gateway.test/api/v1/research/jobs/job-1/cancel');
    expect(sent(0).init.method).toBe('POST');
    expect(sent(1).url).toBe('http://gateway.test/api/v1/research/jobs/job-1');
  });
  it('shows the true state when the job ended first (409)', async () => {
    const conflict = () => new Response(null, { status: 409 });
    const { service } = setup(conflict, view('Completed'));
    await expect(service.cancelResearch('job-1')).resolves.toMatchObject({ status: 'Completed' });
  });
  it('returns null for a cancel of an unknown job and throws for 429', async () => {
    const missing = () => new Response(null, { status: 404 });
    const busy = () => new Response(null, { status: 429 });
    const { service } = setup(missing, missing, busy);
    await expect(service.cancelResearch('x')).resolves.toBeNull();
    await expect(service.cancelResearch('x')).rejects.toMatchObject({ status: 429 });
  });
});
