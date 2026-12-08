# Architecture

## Layers

```
controllers → services → repositories → entities (Postgres via TypeORM)
                 ↘ common/ (auth, http, data helpers)
```

The layout is **by layer, not by feature**. Do not create per-feature folders; `modules/*.module.ts` only wire controllers and services together.

| Folder | Holds | Rules |
|---|---|---|
| `src/controllers/` | `x.controller.ts` | Thin: parse input (DTO), call one service method, return its result. `@ApiTags` on every controller, `@ApiBearerAuth` unless the route is `@Public()`, `@Roles(...)` on every non-public controller. |
| `src/services/` | `x.service.ts` | Business rules. They depend on repository **abstract classes** only, never on TypeORM, `DataSource` or `EntityManager`. They shape responses themselves (there is no mapper layer), so entities and hashes never leak. |
| `src/repositories/` | `x.repository.ts` | One abstract class per aggregate (the DI token and the domain type), plus its `TypeOrm*` implementation. They return domain objects, `null`, booleans or discriminated outcomes (`{ result: 'ok' \| 'email_taken' }`) and throw no business errors. A non-UUID id is answered as "not found" (`common/data/uuid.ts`), never sent to Postgres. |
| `src/entities/` | `x.entity.ts` | TypeORM entities: UUID keys, snake_case columns, `timestamptz`. Listed in `src/database/entities.ts`. |
| `src/dtos/` | `x.dto.ts` | class-validator DTOs; every property is decorated; messages are the exact user-visible text. |
| `src/database/` | data source, migrations, `create-admin.ts` | See [database.md](database.md). |
| `src/common/` | `auth/`, `http/`, `data/`, `testing/`, `version.ts` | Shared helpers. `common/testing/fakes.ts` holds the in-memory repositories used by unit tests. |
| `src/modules/` | `x.module.ts` | Wiring. `RepositoriesModule.forRoot(store)` is `@Global()` and provides every repository: Postgres, or the in-memory fakes for unit tests. |
| `src/mock/` | demo data and seeder | `SEED_DEMO=true`, never in production, idempotent. |

`AppModule.forRoot({ kind: 'postgres' })` is the real app (`main.ts`); `AppModule.forRoot({ kind: 'memory' })` boots the same app on in-memory repositories for unit tests.

### Multi-table repositories

Repositories that write several tables in one transaction may inject `DataSource`. Allowed: `TypeOrmUsersRepository` (users, user_apps, user_tokens). `TypeOrmAdminsRepository.remove` relies on the `ON DELETE CASCADE` from admins to admin_sessions.

## HTTP contract

Global prefix `/api`. Pipes, the exception filter, the response envelope and the auth guard are `APP_*` providers in `AppModule`; `common/http/configure-app.ts` sets the prefix, CORS and Swagger and is shared by `main.ts` and the tests.

- **Success**: `{ success: true, data, message, meta?, timestamp }`. `message` is the body's own `message` when it has one, otherwise `"OK"`. 204 responses have no body.
- **Failure**: `{ success: false, error: { code, message, details?, ...extra }, timestamp }`. `code` is a stable `ErrorCode` (`common/http/error-code.ts`); clients branch on it, never on the message. Validation failures (422 `VALIDATION_ERROR`) list every field in `details: [{ field, issue }]`. 429 carries `retryAfterSeconds` and a `Retry-After` header. 5xx messages are always "Something went wrong." and only unexpected errors are logged with a stack.
- **CORS**: only the origins in `CORS_ORIGINS`.
- **Swagger**: `/api/docs` and `/api/docs-json`; off in production unless `SWAGGER_ENABLED=true`, then behind Basic auth.

## Auth and roles

- **Client apps**: `POST /api/auth/signin` (`@Public()`) with `{ clientId, email, passcode }`. One bcrypt comparison per request; every mismatch answers 401 `INVALID_CREDENTIALS` with `attemptsLeft`.
- **Admins**: `POST /api/auth/admin/signin` (`@Public()`) with `{ email, passcode }` returns an HS256 JWT `{ sid }` (12 h). `JwtAuthGuard` (`APP_GUARD`) checks that the session and its admin still exist, enforces that admin's own inactivity setting, and checks `@Roles`.
- **Roles**: `owner` reaches everything. `admin` reaches only `/admin/me`, `/admin/users*`, `/admin/apps/options` and sign-out. A route without `@Roles` is owner-only. Wrong role: 403 `ADMIN_ROLE_REQUIRED`.
- Access changes (add or remove an admin) need the owner's own passcode again; a wrong one counts as a failed sign-in for the IP.
- Failed passcodes (users, admins, owner confirmation) are counted per IP; see `services/ip-blocking.service.ts`.

## Routes

| Method and path | Roles | Notes |
|---|---|---|
| POST `/auth/signin` | public | client-app sign-in |
| POST `/auth/admin/signin` | public | admin sign-in |
| POST `/auth/signout` | owner, admin | ends this session |
| GET `/health` | public | `{ status, version, db }` |
| GET `/admin/me` | owner, admin | sidebar identity |
| GET, POST `/admin/admins`; DELETE `/admin/admins/:id`; POST `/admin/admins/:id/passcode/send` | owner | admins |
| GET, POST `/admin/users`; POST `/admin/users/:id/tokens`; DELETE `/admin/users/:id/tokens/active`; POST `/admin/users/:id/tokens/send` | owner, admin | users and tokens |
| GET `/admin/token-log` | owner | masked sent log |
| GET `/admin/apps/options` | owner, admin | app names for assignment |
| GET, POST `/admin/apps`; POST `/admin/apps/:id/secret`; PATCH, DELETE `/admin/apps/:id` | owner | client apps |
| GET `/admin/security/ips`; POST `/admin/security/ips/trust`; DELETE `/admin/security/ips/:ip/trust`; POST, DELETE `/admin/security/ips/:ip/block` | owner | IP blocking |
| GET `/admin/settings`; PUT `/admin/settings/{tokens,auto-block,session}`; POST `/admin/settings/admin-passcode` | owner | settings (session and passcode act on the caller) |
