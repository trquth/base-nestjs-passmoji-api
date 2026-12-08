# Tasks

## 1. Database layer
- [x] 1.1 Add `typeorm`, `pg` and `@nestjs/typeorm` (exact pins); add `src/database/{database.module,data-source,db-url}.ts`; make `DATABASE_URL` required in `validateEnv()`
- [x] 1.2 Add entities in `src/entities/*.entity.ts` per design.md, with explicit constraint and index names
- [x] 1.3 Add migration `InitialSchema` with a working `down`; test `migration:run` then `migration:revert` on an empty schema

## 2. Repositories
- [x] 2.1 Rewrite `users`, `apps`, `ip`, `settings`, `session` and admin repositories on TypeORM behind their abstract classes (non-UUID ids answer "not found")
- [x] 2.2 Add `@Global() RepositoriesModule.forRoot(store)` (Postgres or memory); remove repository providers from the feature modules
- [x] 2.3 Move the in-memory versions to `src/common/testing/fakes.ts` for unit tests
- [x] 2.4 Make the demo seeder idempotent on the database, and refuse to run in production

## 3. Tooling and tests
- [x] 3.1 Add `scripts/db.sh` and the `pnpm db:*` scripts
- [x] 3.2 Split vitest into `unit` and `integration`; add `test/integration/support/{global-setup,harness}.ts` (`TEST_DATABASE_URL` or PGlite; `describeDb`, `createTestSchema`, `bootApp`); `migrations.e2e.spec.ts`
- [x] 3.3 Add `test/integration/persistence.e2e.spec.ts`: users, tokens, apps, IP state and settings survive an app restart
- [x] 3.4 Docs: `docs/database.md`, `docs/architecture.md`, `README.md`, `.env.example`
- [x] 3.5 `pnpm build && pnpm lint && pnpm test`
