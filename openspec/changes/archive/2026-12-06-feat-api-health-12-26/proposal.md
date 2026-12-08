# Proposal

## Why
The admin sidebar shows "Passmoji v[X.Y.Z]" under the admin's name, and the admin client needs a cheap way to tell "API down" apart from "signed out". The API has no health or version endpoint.

## What Changes
- Add a public `GET /api/health` that returns `{ status: "ok" | "degraded", version, db: "up" | "down" }`. `version` comes from `package.json`, read once at boot through `src/common/version.ts`.
- If the database ping fails, answer 503 with the same envelope as a failure (`SERVICE_UNAVAILABLE`), so monitors see it go down.

## Capabilities

### New Capabilities
- `api-health`: liveness, database reachability and the running version.

### Modified Capabilities
None.

## Impact
- Code: `src/controllers/health.controller.ts`, `src/services/health.service.ts`, `src/repositories/health.repository.ts` (`SELECT 1`), `src/common/version.ts`.
- ErrorCode: add `SERVICE_UNAVAILABLE`.
- Design: Users, Apps, Security and Settings sidebar footer ("Passmoji v[X.Y.Z]").
