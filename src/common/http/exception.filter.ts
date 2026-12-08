import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { ErrorCode } from './error-code.js';

const SOMETHING_WRONG = 'Something went wrong.';

/** Code for exceptions Nest throws itself (unknown route, bad JSON...), which carry no code of ours. */
function codeForStatus(status: number): ErrorCode {
  if (status === 401) return ErrorCode.UNAUTHORIZED;
  if (status === 403) return ErrorCode.FORBIDDEN;
  if (status === 404) return ErrorCode.NOT_FOUND;
  if (status === 400) return ErrorCode.VALIDATION_ERROR;
  if (status >= 500) return ErrorCode.INTERNAL_ERROR;
  return ErrorCode.UNPROCESSABLE;
}

/** Every failure as `{ success: false, error: { code, message, details?, ...extra }, timestamp }`. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const timestamp = new Date().toISOString();
    if (!(exception instanceof HttpException)) {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: { code: ErrorCode.INTERNAL_ERROR, message: SOMETHING_WRONG },
        timestamp,
      });
      return;
    }
    const status = exception.getStatus();
    const body = exception.getResponse();
    const o =
      typeof body === 'object'
        ? (body as Record<string, unknown>)
        : { message: body };
    // Nest's own exceptions put `error: "Not Found"` and `statusCode` in the body; ours never do.
    const { code, message, error: _e, statusCode: _s, ...rest } = o;
    const ours = typeof code === 'string';
    let text = typeof message === 'string' ? message : exception.message;
    if (!ours && status === 404) text = 'Not found.';
    if (status >= 500 && !ours) text = SOMETHING_WRONG;
    if (typeof rest.retryAfterSeconds === 'number')
      res.setHeader('Retry-After', String(rest.retryAfterSeconds));
    res.status(status).json({
      success: false,
      error: { code: ours ? code : codeForStatus(status), message: text, ...rest },
      timestamp,
    });
  }
}
