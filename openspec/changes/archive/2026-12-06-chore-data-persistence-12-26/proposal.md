# Proposal

## Why
Every repository is in-memory (`InMemory*Repository`), so a restart loses users, tokens, apps, IP history, settings and the admin passcode. The foundation change deferred PostgreSQL (task 1.3, superseded here). `base-nestjs-piclingo-api` already runs on Neon Postgres with TypeORM and migrations; the Passmoji API adopts the same stack before the admin accounts change adds more state.

## What Changes
- Add TypeORM 1.x with `pg`. Settings: `synchronize: false`, UUID primary keys, snake_case columns, `timestamptz` timestamps, explicit constraint and index names.
- Add `src/database/`: `database.module.ts` (lists `ENTITIES`), `data-source.ts` for the CLI, `db-url.ts`, and `migrations/`. The first migration creates every table. Every migration has a working `down`.
- Add `src/entities/`: `admin`, `admin-session`, `user`, `user-app`, `user-token`, `app`, `ip-record`, `settings`, `token-delivery`. Failed attempts stay counted on `ip_records` (count, window start, apps tried), as the in-memory record did.
- Rewrite each repository against TypeORM behind its abstract class. Add a `@Global() RepositoriesModule.forRoot(store)` that provides them all: Postgres, or the in-memory fakes for unit tests (`AppModule.forRoot({ kind: 'memory' })`). Method changes: `SessionRepository.touch()` replaces in-place mutation, and tokens get an `id`. Multi-table writes run in one transaction, and the repositories that do this are listed by name in `docs/architecture.md`.
- Make `DATABASE_URL` required in `validateEnv()`. The app fails at boot without it.
- Run the demo seed (`SEED_DEMO=true`, never when `NODE_ENV=production`) against the database. It is idempotent.
- Add `scripts/db.sh` and the `pnpm db:*` scripts: migrate, status, revert, generate, create. `.env` is parsed without being sourced, and any write to a non-local database is confirmed first.
- Split vitest into a `unit` project (the app on in-memory fakes in `src/common/testing/fakes.ts`) and an `integration` project (real Postgres, one `it_*` schema per file built by the real migrations, helpers `describeDb`, `createTestSchema`, `bootApp`). The integration project uses `TEST_DATABASE_URL`, or an in-process PGlite served over the Postgres protocol when it is unset, so it runs on any machine.

## Capabilities

### New Capabilities
- `data-persistence`: durable Postgres storage with migrations and isolated integration tests.

### Modified Capabilities
None. Behaviour of every route stays the same.

## Impact
- Code: `src/repositories/*`, new `src/entities/*` and `src/database/*`, `src/modules/repositories.module.ts`, `src/config/env.ts`, `src/mock/*`, `test/*`.
- Dependencies: `typeorm`, `pg`, `@nestjs/typeorm` (exact pins).
- Env: `DATABASE_URL` (required), `TEST_DATABASE_URL` (integration tests).
- Docs: fill in `docs/database.md`, update `docs/architecture.md`, `README.md`, `.env.example`.
