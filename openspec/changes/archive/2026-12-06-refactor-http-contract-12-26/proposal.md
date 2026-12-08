# Proposal

## Why
The Passmoji API returns raw success bodies, guards admin routes with a per-controller `AdminGuard`, has no Swagger and no CORS. `base-nestjs-piclingo-api` uses one contract for every client: a success envelope, error details per field, a global JWT guard with `@Public()` and `@Roles()`, and Swagger at `/api/docs`. Adopting the same contract lets both admin apps share their API client, and roles (from `feat-admin-accounts-12-26`) need a global guard.

## What Changes
- **BREAKING** Wrap every success response in `{ success: true, data, message, meta?, timestamp }`, using a `ResponseInterceptor` (`APP_INTERCEPTOR`). Lists (`/admin/users`, `/admin/security/ips`) return `data: { items, counts }`. `meta` is reserved for paginated lists; none exist yet, so no route sends it. `message` is the body's own `message` when it has one, else `"OK"`. 204 responses keep an empty body.
- Failures become `{ success: false, error: { code, message, details?: [{ field, issue }], ...extra }, timestamp }`:
  - Validation errors list every failing field in `details`.
  - `attemptsLeft` and `retryAfterSeconds` stay in `error`.
  - A 429 also sends a `Retry-After` header.
- Add a global `JwtAuthGuard` (`APP_GUARD`) that keeps today's session and inactivity checks. Add decorators: `@Public()` for `/auth/signin`, `/auth/admin/signin` and `/health`; `@Roles(...)`, which returns 403 `ADMIN_ROLE_REQUIRED` (a route without roles is owner-only); `@CurrentAdmin()`. Remove `AdminGuard`.
- Add Swagger at `/api/docs` and `/api/docs-json`, with `@ApiTags` on every controller and `@ApiBearerAuth` on non-public ones. In production it is off unless `SWAGGER_ENABLED=true`, and then it sits behind Basic auth (`SWAGGER_USER`, `SWAGGER_PASSWORD`, compared in constant time).
- Enable CORS for the origins in `CORS_ORIGINS` (comma-separated). With none set, CORS is off.
- Add `src/common/http/configure-app.ts`, shared by `main.ts` and the test harness so tests boot the same app.

## Capabilities

### New Capabilities
- `http-contract`: the response envelope, error format, global auth guard, Swagger and CORS.

### Modified Capabilities
None. Route paths, statuses and messages are unchanged; only their wrapping changes.

## Impact
- Code: `src/main.ts`, `src/app.module.ts`, `src/common/http/*` (new `envelope.ts`, `response.interceptor.ts`, `page.ts`, `configure-app.ts`), `src/common/auth/*` (new `jwt-auth.guard.ts`, `public.decorator.ts`, `roles.decorator.ts`, `current-admin.decorator.ts`), and every controller.
- ErrorCode: add `ADMIN_ROLE_REQUIRED`.
- Dependencies: `@nestjs/swagger` (exact pin), the nest-cli swagger plugin.
- **Admin client** (`base-react-passmoji-admin/src/lib/api/http.ts`): must unwrap `data` and read `error.details`. This is a follow-up in that repo, not part of this change.
- Docs: `docs/architecture.md` (contract section), `README.md` (`CORS_ORIGINS`, `SWAGGER_*`).
