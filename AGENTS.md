# Agents

**Passmoji** signs people in to client apps (Dicto., Lexigram990, PicLingo...) with a 20-emoji passcode an admin gives them. This repo is its NestJS API: the sign-in endpoint client apps call, and the API behind **Passmoji Admin** (`../base-react-passmoji-admin`). Design source: the Claude Design canvas "Passmoji" (Login, Users, Apps, Security, Settings, Loading & Modals). Structure follows `../base-nestjs-piclingo-api`.

## Workflow

- List every planned change and wait for the user's confirmation before you edit.
- Features go through OpenSpec: propose, user confirms, apply, user reviews, archive. One change at a time; after a change is applied, stop for review before the next, unless the user asked to apply several.
- "Done" means `pnpm build && pnpm lint && pnpm test` pass (the integration project included).

## Spec-driven changes (OpenSpec)

Features live in `openspec/`: one change and one spec per capability (`openspec/changes/<change>/specs/<capability>/spec.md`). Archived capabilities live in `openspec/specs/<capability>/spec.md`.

### Spec naming

A **change** is named `<type>-<capability>-<MM-YY>`: the kind of work, the capability it touches, and the month and year it was opened.

- **Type** (one of): `feat` (new capability or route), `fix` (a bug, or a gap against the design), `refactor`, `perf`, `docs`, `test`, `chore`.
- **Capability**: lower-case kebab-case, ASCII, a stable noun phrase with no type and no date: `auth`, `admin-accounts`, `http-contract`, `token-email`. It outlives the change.
- **Date**: `MM-YY` of the month the change was opened (`12-26` = December 2026). It never changes.
- **Examples**: `feat-admin-accounts-12-26`, `fix-auth-email-signin-12-26`, `refactor-http-contract-12-26`.
- **Not allowed**: version suffixes (`-v2`), phase words, the word `spec`, spaces or capitals.
- A change that only alters requirements of an archived capability names that capability and writes `## MODIFIED Requirements` (each MODIFIED block restates the whole requirement and keeps every scenario name the main spec has). The capability must be archived first.
- **One concern per change**: if the name needs "and", split it.
- A docs or tooling change with no behaviour sets `skip_specs: true` in its `.openspec.yaml`.

### Spec format

- `proposal.md`: `# Proposal` / `## Why` / `## What Changes` / `## Capabilities` (`### New Capabilities`, `### Modified Capabilities`) / `## Impact`.
- `spec.md`: `# Spec Delta` / `## Purpose` / `## ADDED|MODIFIED Requirements` / `### Requirement: <name>` starting "The system SHALL..." / `#### Scenario: <name>` with `- **WHEN**`, `- **THEN**`, `- **AND**`.
- Scenarios name the HTTP method and path, the status and the `ErrorCode`, and quote user-visible messages exactly.
- `tasks.md`: `# Tasks` / `## 1. <group>` / `- [ ] 1.1 ...`, naming the class, method and tests. The last tasks are always "Docs: ..." and "`pnpm build && pnpm lint && pnpm test`".
- Check with `openspec validate --all --strict`.
