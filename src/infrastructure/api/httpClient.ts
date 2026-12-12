import { ApiError, apiErrorFromResponse } from './apiError';
export { ApiError } from './apiError';
export type { FieldErrors } from './apiError';
export const defaultApiBaseUrl = 'http://localhost:8080';
export interface HttpClientOptions {
  baseUrl?: string;
  fetch?: typeof fetch;
  newId?: () => string;
  now?: () => number;
}
export interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  /** Send the same value again when you retry a StartResearch call. */
  idempotencyKey?: string;
  /** Reuse one ID for all calls that belong to one user action. The client creates one if you omit it. */
  correlationId?: string;
}
export interface HealthState {
  healthy: true;
  status: string;
}
export interface HttpClient {
  readonly baseUrl: string;
  request<T>(path: string, options?: RequestOptions): Promise<T>;
  checkHealth(options?: Pick<RequestOptions, 'signal' | 'correlationId'>): Promise<HealthState>;
}
/** Use the configured value, or the Gateway default when the value is empty. */
export function resolveApiBaseUrl(configured: string | undefined): string {
  const value = configured?.trim();
  return (value ? value : defaultApiBaseUrl).replace(/\/+$/, '');
}
export function createHttpClient(options: HttpClientOptions = {}): HttpClient {
  const baseUrl = resolveApiBaseUrl(options.baseUrl);
  const fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const newId = options.newId ?? (() => globalThis.crypto.randomUUID());
  const now = options.now ?? Date.now;
  async function send(path: string, request: RequestOptions): Promise<Response> {
    const correlationId = request.correlationId ?? newId();
    const hasBody = request.body !== undefined;
    // Send Content-Type only with a body. A header on GET calls adds a needless CORS preflight.
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Correlation-ID': correlationId,
    };
    if (hasBody) headers['Content-Type'] = 'application/json';
    if (request.idempotencyKey) headers['Idempotency-Key'] = request.idempotencyKey;
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${path}`, {
        method: request.method ?? 'GET',
        headers,
        body: hasBody ? JSON.stringify(request.body) : undefined,
        signal: request.signal,
      });
    } catch (error) {
      // Let callers tell a user abort from a network failure.
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      throw new ApiError({
        status: 0,
        code: 'network_error',
        message: 'The Gateway is not reachable.',
        correlationId,
      });
    }
    if (response.ok) return response;
    const text = await response.text().catch(() => '');
    let body: unknown;
    try {
      body = text ? JSON.parse(text) : undefined;
    } catch {
      body = undefined;
    }
    throw apiErrorFromResponse(response.status, body, response.headers, now(), correlationId);
  }
  return {
    baseUrl,
    async request<T>(path: string, request: RequestOptions = {}): Promise<T> {
      const response = await send(path, request);
      if (response.status === 204) return undefined as T;
      const text = await response.text();
      return (text ? JSON.parse(text) : undefined) as T;
    },
    async checkHealth(request = {}) {
      const response = await send('/health', request);
      return { healthy: true, status: (await response.text()).trim() || 'Healthy' };
    },
  };
}
