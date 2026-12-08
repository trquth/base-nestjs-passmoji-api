# Coding standards

## Files and names

| Kind | File | Class |
|---|---|---|
| Controller | `x.controller.ts` | `XController` |
| Service | `x.service.ts` | `XService` |
| Repository | `x.repository.ts` | `XRepository` (abstract) + `TypeOrmXRepository` |
| Entity | `x.entity.ts` | `XEntity` |
| DTO | `x.dto.ts` | `XDto`, `XQuery` |
| Module | `x.module.ts` | `XModule` |
| Migration | `<timestamp>-<name>.ts` | `<Name><timestamp>` |
| Unit test | `test/<area>/<area>.spec.ts` | |
| Integration test | `test/integration/<area>.e2e.spec.ts` | |

## Controllers

- Decorators on one line: `@Public() @Post('signin') @HttpCode(200)`.
- `@HttpCode(204)` for empty responses; `@HttpCode(200)` for POST actions that create nothing.
- Read the caller with `@CurrentAdmin()`, never from the raw request.

## Errors

- Throw `err(status, ErrorCode.X, 'User-visible message.', extra?)`.
- Every new failure case gets an `ErrorCode` (if no existing one fits) and a test.
- Wrong credentials of any kind answer the same status, code and message; never reveal which part was wrong.

## TypeScript and modules

- ESM with `nodenext`: **relative imports end in `.js`**.
- Dependencies are pinned to exact versions (`pnpm-workspace.yaml` has `savePrefix: ""`).
- No `any` in `src/` unless a library forces it.

## Tooling

- Lint: `pnpm lint` (oxlint, type-aware). Format: `pnpm format` (prettier, single quotes, trailing commas).
- Tests: Vitest, two projects. `unit` boots the app on in-memory repositories (`test/helpers/app.ts`); `integration` boots it on Postgres (`test/integration/support/harness.ts`).
- Done means `pnpm build && pnpm lint && pnpm test` all pass.
