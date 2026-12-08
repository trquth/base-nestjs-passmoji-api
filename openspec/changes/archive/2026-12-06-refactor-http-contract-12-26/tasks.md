# Tasks

## 1. Envelope and errors
- [x] 1.1 Add `envelope.ts` (`envelope()`, `PageMeta` for future paginated lists) and `ResponseInterceptor`; register it as `APP_INTERCEPTOR`
- [x] 1.2 Update `AllExceptionsFilter`: wrap as `error`, put validation `details[]` from class-validator, keep `extra`, and set `Retry-After` on 429; register it as `APP_FILTER`
- [x] 1.3 Unit tests for the interceptor and filter: success, 204, 422 details, 429 header, 500 message

## 2. Auth guard
- [x] 2.1 Add `JwtAuthGuard` (`APP_GUARD`) from `AdminGuard` logic, plus `@Public()`, `@Roles()` and `@CurrentAdmin()`; remove `AdminGuard`
- [x] 2.2 Mark `/auth/signin`, `/auth/admin/signin` and `/health` as `@Public()`; add `ErrorCode.ADMIN_ROLE_REQUIRED`

## 3. Swagger, CORS, bootstrap
- [x] 3.1 Add `configure-app.ts` (prefix, pipes, CORS, Swagger) used by `main.ts` and `test/helpers/app.ts`
- [x] 3.2 Add Swagger gating and Basic auth; add `@ApiTags` and `@ApiBearerAuth` on controllers
- [x] 3.3 Specs: `test/http/http-contract.spec.ts` (envelope, details, 404 `NOT_FOUND`, 5xx text, CORS allowed and denied, Swagger dev/production/Basic auth) and `test/integration/http-contract.e2e.spec.ts` (envelope on every GET route on Postgres)
- [x] 3.4 Update existing specs to read `body.data`
- [x] 3.5 Docs: `docs/architecture.md`, `README.md`, `.env.example`
- [x] 3.6 `pnpm build && pnpm lint && pnpm test`
