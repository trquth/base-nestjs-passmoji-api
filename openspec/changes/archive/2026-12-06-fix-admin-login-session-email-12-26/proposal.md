# Proposal

## Why
The design's admin sign-in (Login 6) asks for **Email** and **Passcode**, and each admin now has their own passcode (`feat-admin-accounts-12-26`). `POST /auth/admin/signin` accepts only a passcode, checked against one shared hash.

## What Changes
- `POST /api/auth/admin/signin` takes `{ email, passcode }`. The admin is found by email, ignoring case.
- One bcrypt comparison always runs (against a dummy hash for an unknown email), so response time does not reveal whether an email exists.
- A failure answers 401 `INVALID_CREDENTIALS` with `attemptsLeft`; the IP block rules are unchanged.
- The session is bound to the admin id. Success updates `lastSignInAt`, and the response also carries `admin: { id, name, email, role }`.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `admin-login-session`: sign-in takes an email and the admin's own passcode.

## Impact
- Depends on: `feat-admin-accounts-12-26`.
- Code: `src/dtos/admin-login.dto.ts`, `src/services/admin-login-session.service.ts`, `src/repositories/session.repository.ts`.
- Admin client: the login form sends `email`.
