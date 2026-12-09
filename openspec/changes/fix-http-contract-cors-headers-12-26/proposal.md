# Proposal

## Why
A 429 carries the wait in a `Retry-After` header, and the admin app shows it on Login 4 ("Sign-in paused"). Browsers hide every response header that CORS does not expose. So a cross-origin client (Passmoji Admin on its own domain) cannot read `Retry-After`; it can only read the body's `error.retryAfterSeconds`.

## What Changes
- CORS exposes `Retry-After` to the listed origins.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `http-contract`: CORS exposes `Retry-After`.

## Impact
- Code: `src/common/http/configure-app.ts` (`exposedHeaders: ['Retry-After']`).
- ErrorCode: none.
- Docs: the CORS line in `docs/architecture.md`.
- Admin client: `feat-admin-auth-12-26` reads `error.retryAfterSeconds` first and the header second.
- Design views: Login 4.
