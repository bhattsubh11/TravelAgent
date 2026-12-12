import { ServiceError, type FieldErrors } from '@/core/application/errors';
export type { FieldErrors } from '@/core/application/errors';
export interface ApiErrorInit {
  status: number;
  code: string;
  message?: string;
  fieldErrors?: FieldErrors;
  correlationId?: string;
  retryAfterMs?: number;
}
/** One error type for every failed API call. Status 0 means the request never reached the Gateway. */
export class ApiError extends ServiceError {
  readonly correlationId: string | undefined;
  readonly retryAfterMs: number | undefined;
  constructor(init: ApiErrorInit) {
    super(init.message ?? init.code, init.status, init.code, init.fieldErrors);
    this.name = 'ApiError';
    this.correlationId = init.correlationId;
    this.retryAfterMs = init.retryAfterMs;
  }
}
const nullable = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined;
/** Server keys look like `Country`, `Request.DepartureDate`, or `Preferences[0]`. Form fields use camelCase. */
export function normalizeFieldName(key: string): string {
  const last = key.split('.').pop() ?? key;
  const name = last.replace(/\[\d+\]$/, '');
  return name.charAt(0).toLowerCase() + name.slice(1);
}
function parseFieldErrors(value: unknown): FieldErrors {
  const result: FieldErrors = {};
  if (typeof value !== 'object' || value === null) return result;
  for (const [key, messages] of Object.entries(value)) {
    const list = (Array.isArray(messages) ? messages : [messages]).filter(
      (item): item is string => typeof item === 'string',
    );
    if (list.length === 0) continue;
    const field = normalizeFieldName(key);
    result[field] = [...(result[field] ?? []), ...list];
  }
  return result;
}
/** `Retry-After` is seconds or an HTTP date. The browser can read it only if the Gateway exposes the header. */
export function parseRetryAfter(value: string | null, now: number): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}
/**
 * Builds an ApiError from a failed response.
 * The middle tier puts the error code in the ProblemDetails `title`
 * and the correlation ID in the `correlationId` extension.
 */
export function apiErrorFromResponse(
  status: number,
  body: unknown,
  headers: Pick<Headers, 'get'>,
  now: number,
  fallbackCorrelationId?: string,
): ApiError {
  const problem =
    typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const fieldErrors = parseFieldErrors(problem.errors);
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  const title = nullable(problem.title);
  const code = hasFieldErrors
    ? 'validation_failed'
    : status === 429
      ? 'rate_limited'
      : (title ?? `http_${status}`);
  return new ApiError({
    status,
    code,
    message: nullable(problem.detail) ?? title,
    fieldErrors,
    correlationId:
      nullable(problem.correlationId) ??
      nullable(headers.get('X-Correlation-ID')) ??
      fallbackCorrelationId,
    retryAfterMs: parseRetryAfter(headers.get('Retry-After'), now),
  });
}
