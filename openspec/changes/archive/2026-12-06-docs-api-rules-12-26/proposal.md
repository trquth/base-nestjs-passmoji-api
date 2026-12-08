# Proposal

## Why
The Passmoji API has no written rules: no `CLAUDE.md`, no `AGENTS.md`, no `docs/`, and no project context in `openspec/config.yaml`. Its sibling `base-nestjs-piclingo-api` has them, and the changes that follow (persistence, HTTP contract, admins) move this repo onto that structure. The rules must exist first, so every later change is checked against the same text.

## What Changes
- Add `CLAUDE.md`. It imports `docs/*.md` with `@docs/...` and states three meta-rules: read the relevant rule files before a task, update them after it, and keep `README.md` current whenever setup, commands, env vars or deploy change.
- Add `AGENTS.md` with the workflow (list planned changes, wait for confirmation, one OpenSpec change at a time, stop for review after each) and the "Spec naming" rule `<type>-<capability>-<MM-YY>`.
- Add the rule docs, modeled on piclingo-api:
  - `docs/README.md`: the index.
  - `docs/architecture.md`: layers by folder (`controllers → services → repositories → entities`, `common/`, `modules/` only for wiring); no feature folders; no mapper layer, so services shape responses; repositories return entities, `null` or discriminated outcomes and throw no business errors.
  - `docs/coding-standards.md`: file and class suffixes; decorators on one line; `@HttpCode(204)` for empty bodies and `@HttpCode(200)` for POST actions; `.js` relative imports; exact dependency pins; oxlint and prettier; "done" means `pnpm build && pnpm lint && pnpm test`.
  - `docs/ai-instructions.md`: never log a secret, token or passcode; every new failure gets an `ErrorCode` and a test; a bug fix comes with a test that fails without it.
  - `docs/database.md` and `docs/deployment.md`: stubs that `chore-data-persistence-12-26` fills in.
- Add a `context:` block to `openspec/config.yaml`: the naming rule, English, and the rule that scenarios name the HTTP method, path, status and `ErrorCode`.
- Add `README.md`: what Passmoji is, setup, a command table, env vars, and a route summary.

## Capabilities

### New Capabilities
None. Docs only (`skip_specs: true`).

### Modified Capabilities
None.

## Impact
- Files: `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/*.md`, `openspec/config.yaml`. No source changes.
- Reference: `../base-nestjs-piclingo-api/{CLAUDE.md,docs/*}` and `../base-react-piclingo-admin/AGENTS.md` ("Spec naming").
