import { ValidationError, ValidationPipe } from '@nestjs/common';
import { ErrorCode, err, type ErrorDetail } from './error-code.js';

/** Every failing field, depth first, with its first message. Nested fields are joined with dots. */
export function toDetails(
  errors: ValidationError[],
  parent = '',
): ErrorDetail[] {
  const out: ErrorDetail[] = [];
  for (const e of errors) {
    const field = parent ? `${parent}.${e.property}` : e.property;
    if (e.constraints)
      out.push({ field, issue: Object.values(e.constraints)[0] });
    if (e.children?.length) out.push(...toDetails(e.children, field));
  }
  return out;
}

/** Global pipe: unknown fields are rejected; failures are 422 with the first message and every field in `details`. */
export const validationPipe = () =>
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) => {
      const details = toDetails(errors);
      return err(
        422,
        ErrorCode.VALIDATION_ERROR,
        details[0]?.issue ?? 'Invalid request.',
        { details },
      );
    },
  });
