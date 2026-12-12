import { describe, expect, it, vi } from 'vitest';
import { ApiError, createHttpClient, resolveApiBaseUrl } from './httpClient';
import { normalizeFieldName, parseRetryAfter } from './apiError';
const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
function setup(response: Response | (() => Promise<Response>)) {
  const fetch = vi.fn<typeof globalThis.fetch>(() =>
    typeof response === 'function' ? response() : Promise.resolve(response),
  );
  let counter = 0;
  const client = createHttpClient({
    baseUrl: 'http://gateway.test/',
    fetch,
    newId: () => `id-${++counter}`,
    now: () => Date.parse('2027-01-01T00:00:00Z'),
  });
  const call = () => fetch.mock.calls[0]!;
  const headers = () => call()[1]!.headers as Record<string, string>;
  return { client, fetch, call, headers };
}
async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}
describe('resolveApiBaseUrl', () => {
  it('uses the Gateway default and trims trailing slashes', () => {
    expect(resolveApiBaseUrl(undefined)).toBe('http://localhost:8080');
    expect(resolveApiBaseUrl('  ')).toBe('http://localhost:8080');
    expect(resolveApiBaseUrl('http://api.test:9000//')).toBe('http://api.test:9000');
  });
});
describe('request headers', () => {
  it('sends a new X-Correlation-ID for each call and no Content-Type on GET', async () => {
    const { client, fetch, headers } = setup(json({ ok: true }));
    await client.request('/api/v1/countries');
    expect(fetch.mock.calls[0]![0]).toBe('http://gateway.test/api/v1/countries');
    expect(headers()['X-Correlation-ID']).toBe('id-1');
    expect(headers()['Content-Type']).toBeUndefined();
    expect(headers()['Idempotency-Key']).toBeUndefined();
  });
  it('sends JSON body, Idempotency-Key, and a caller correlation ID', async () => {
    const { client, call, headers } = setup(json({ jobId: 'j1' }, { status: 202 }));
    const result = await client.request<{ jobId: string }>('/api/v1/research/jobs', {
      method: 'POST',
      body: { country: 'ID' },
      idempotencyKey: 'key-1',
      correlationId: 'action-7',
    });
    expect(result.jobId).toBe('j1');
    expect(call()[1]!.method).toBe('POST');
    expect(call()[1]!.body).toBe('{"country":"ID"}');
    expect(headers()).toMatchObject({
      'Content-Type': 'application/json',
      'Idempotency-Key': 'key-1',
      'X-Correlation-ID': 'action-7',
    });
  });
  it('passes the abort signal to fetch and rethrows aborts unchanged', async () => {
    const abort = new DOMException('Aborted', 'AbortError');
    const { client, call } = setup(() => Promise.reject(abort));
    const controller = new AbortController();
    await expect(client.request('/x', { signal: controller.signal })).rejects.toBe(abort);
    expect(call()[1]!.signal).toBe(controller.signal);
  });
  it('returns undefined for 204', async () => {
    const { client } = setup(new Response(null, { status: 204 }));
    await expect(client.request('/x', { method: 'POST' })).resolves.toBeUndefined();
  });
});
describe('error mapping', () => {
  it('parses ProblemDetails code and correlation ID', async () => {
    const { client } = setup(
      json(
        { status: 409, title: 'results_not_ready', correlationId: 'server-9' },
        { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    );
    const error = await failure(client.request('/api/v1/research/jobs/j1/results'));
    expect(error).toMatchObject({
      status: 409,
      code: 'results_not_ready',
      correlationId: 'server-9',
      fieldErrors: {},
      retryAfterMs: undefined,
    });
  });
  it('maps ValidationProblemDetails to camelCase field errors', async () => {
    const { client } = setup(
      json(
        {
          title: 'One or more validation errors occurred.',
          status: 400,
          errors: {
            Country: ['Country not supported'],
            'Request.DepartureDate': ['Date is in the past'],
            'Preferences[0]': ['Too long'],
            Destination: ['Too short', 'Invalid'],
          },
        },
        { status: 400 },
      ),
    );
    const error = await failure(client.request('/x', { method: 'POST', body: {} }));
    expect(error.status).toBe(400);
    expect(error.code).toBe('validation_failed');
    expect(error.fieldErrors).toEqual({
      country: ['Country not supported'],
      departureDate: ['Date is in the past'],
      preferences: ['Too long'],
      destination: ['Too short', 'Invalid'],
    });
    expect(error.correlationId).toBe('id-1');
  });
  it('handles 429 with an empty body and Retry-After seconds', async () => {
    const { client } = setup(new Response(null, { status: 429, headers: { 'Retry-After': '7' } }));
    const error = await failure(client.request('/x'));
    expect(error).toMatchObject({ status: 429, code: 'rate_limited', retryAfterMs: 7000 });
    expect(error.correlationId).toBe('id-1');
  });
  it('handles 429 without Retry-After because the browser may not expose it', async () => {
    const { client } = setup(new Response(null, { status: 429 }));
    const error = await failure(client.request('/x'));
    expect(error.retryAfterMs).toBeUndefined();
  });
  it('handles a non-JSON error body', async () => {
    const { client } = setup(new Response('<html>Bad gateway</html>', { status: 502 }));
    const error = await failure(client.request('/x'));
    expect(error).toMatchObject({ status: 502, code: 'http_502' });
  });
  it('maps a network failure to status 0', async () => {
    const { client } = setup(() => Promise.reject(new TypeError('Failed to fetch')));
    const error = await failure(client.request('/x'));
    expect(error).toMatchObject({ status: 0, code: 'network_error', correlationId: 'id-1' });
  });
});
describe('checkHealth', () => {
  it('calls GET /health and returns the status text', async () => {
    const { client, fetch } = setup(new Response('Healthy', { status: 200 }));
    await expect(client.checkHealth()).resolves.toEqual({ healthy: true, status: 'Healthy' });
    expect(fetch.mock.calls[0]![0]).toBe('http://gateway.test/health');
  });
  it('throws ApiError when the Gateway is unhealthy', async () => {
    const { client } = setup(new Response('Unhealthy', { status: 503 }));
    const error = await failure(client.checkHealth());
    expect(error).toMatchObject({ status: 503, code: 'http_503' });
  });
});
describe('helpers', () => {
  it('normalizes field names', () => {
    expect(normalizeFieldName('Country')).toBe('country');
    expect(normalizeFieldName('request.DurationDays')).toBe('durationDays');
    expect(normalizeFieldName('Preferences[2]')).toBe('preferences');
  });
  it('parses Retry-After as seconds or a date', () => {
    const now = Date.parse('2027-01-01T00:00:00Z');
    expect(parseRetryAfter(null, now)).toBeUndefined();
    expect(parseRetryAfter('2', now)).toBe(2000);
    expect(parseRetryAfter('Fri, 01 Jan 2027 00:00:05 GMT', now)).toBe(5000);
    expect(parseRetryAfter('soon', now)).toBeUndefined();
  });
});
