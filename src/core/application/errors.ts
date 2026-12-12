export type FieldErrors = Record<string, string[]>;
/** A failed call to the travel service. UI layers read this without knowing about HTTP adapters. */
export class ServiceError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(message);
    this.name = 'ServiceError';
  }
}
/** A short message for the user. Server error codes are not user text. */
export function userMessage(error: Error): string {
  if (error instanceof ServiceError) {
    if (error.status === 429) return 'Too many requests. Wait a minute, then try again.';
    if (error.status === 0) return 'The server is not reachable.';
    if (error.status >= 500) return 'The server has a problem.';
  }
  return error.message;
}
