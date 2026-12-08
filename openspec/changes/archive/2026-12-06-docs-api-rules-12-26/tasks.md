# Tasks

## 1. Rules
- [x] 1.1 Write `CLAUDE.md`: `@docs/README.md`, `@docs/architecture.md`, `@docs/coding-standards.md`, `@docs/ai-instructions.md`, `@docs/database.md`, `@docs/deployment.md`, and the 3 meta-rules
- [x] 1.2 Write `AGENTS.md`: workflow (propose, confirm, apply, review, archive; one change at a time) and "Spec naming" (types, capability rule, `MM-YY`, forbidden suffixes, MODIFIED only on archived capabilities)
- [x] 1.3 Write `docs/architecture.md` from the current `src/` tree, with the target layout (`entities/`, `database/`, global `RepositoriesModule`) marked as arriving in `chore-data-persistence-12-26`
- [x] 1.4 Write `docs/coding-standards.md` and `docs/ai-instructions.md`
- [x] 1.5 Add stubs for `docs/database.md` and `docs/deployment.md`, and write `docs/README.md` as the index

## 2. OpenSpec and README
- [x] 2.1 Add the `context:` block to `openspec/config.yaml`
- [x] 2.2 Write `README.md`: setup (`nvm use`, `pnpm i`, `.env` from `.env.example`), commands, env vars, routes
- [x] 2.3 `pnpm build && pnpm lint && pnpm test` (unchanged, still green)
