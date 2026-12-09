# Proposal

## Why
A code review of the whole repo produced 22 findings. Nothing in the written rules says how a review is run, how its findings are reported, or how an accepted finding becomes work. Without that, findings stay in a chat and never reach an OpenSpec change. The review flow must be written down so every review ends the same way: a findings table, your decision on each row, and one `fix-` change per accepted concern.

## What Changes
- Add a "Code review" section to `AGENTS.md`:
  - **Run**: read the files in scope, then run `pnpm build && pnpm lint && pnpm test` and report the result as it is.
  - **Report**: one table, sorted by severity (High, Med, Low, Info), with the columns `#`, `Sev`, `Where` (`path:line`), `Finding`, `Suggested fix`. A second table holds quality notes that have no severity.
  - **Decide**: the reviewer edits nothing. The user marks each row accept, defer or reject.
  - **Turn into changes**: each accepted concern becomes one `fix-<capability>-MM-YY` change (or `refactor-`, `perf-`, `test-`, `docs-`). Findings that touch the same capability and the same behaviour share one change; one concern per change. The change goes through the normal flow: propose, user confirms, apply, user reviews, archive.
  - **Severity scale**: High (security hole or data loss, fix first), Med (wrong behaviour in a reachable case), Low (hardening, edge case), Info (a question about the design).
  - **Trace**: the change's `proposal.md` lists the finding numbers it closes under `## Why`.
- Add a short "Reviews" section to `docs/ai-instructions.md`: a review never edits files, never prints a secret, and a bug it finds needs a failing test in the fix change.
- Add the review step to the workflow list in `AGENTS.md` so "stop for review" and "code review" are not confused: "user reviews" is the user checking an applied change; "code review" is the reviewer checking the code.
- Keep `README.md` as is (no setup, command, env var, port or route changes).

## Capabilities

### New Capabilities
None. Docs only (`skip_specs: true`).

### Modified Capabilities
None.

## Impact
- Files: `AGENTS.md`, `docs/ai-instructions.md`. No source changes.
- Later reviews follow this flow; the six `fix-` proposals from the first review are separate changes and are not part of this one.
