import type { ApiErrorBody } from './types';

/** The single error type every API call rejects with, whichever adapter is active. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;
  readonly requestId?: string;

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = body.status;
    this.code = body.code;
    this.fieldErrors = body.fieldErrors ?? {};
    this.requestId = body.requestId;
  }

  static is(err: unknown): err is ApiError {
    return err instanceof ApiError;
  }
}

export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (ApiError.is(err)) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const fail = (status: number, code: string, message: string, fieldErrors?: Record<string, string>) =>
  new ApiError({ status, code, message, fieldErrors });
