import { HttpException } from '@nestjs/common';

/** Machine-readable error codes. Clients branch on these, never on messages. */
export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  ADMIN_ROLE_REQUIRED: 'ADMIN_ROLE_REQUIRED',
  NOT_FOUND: 'NOT_FOUND',
  ADMIN_NOT_FOUND: 'ADMIN_NOT_FOUND',
  UNPROCESSABLE: 'UNPROCESSABLE',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  CANNOT_REMOVE_SELF: 'CANNOT_REMOVE_SELF',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOO_MANY_ATTEMPTS: 'TOO_MANY_ATTEMPTS',
  MAIL_FAILED: 'MAIL_FAILED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ErrorDetail {
  field: string;
  issue: string;
}

export interface ErrorExtra {
  details?: ErrorDetail[];
  [key: string]: unknown;
}

/** Throw with a stable code. `extra` is returned next to code and message. */
export function err(
  status: number,
  code: ErrorCode,
  message: string,
  extra?: ErrorExtra,
): HttpException {
  return new HttpException({ code, message, ...extra }, status);
}
