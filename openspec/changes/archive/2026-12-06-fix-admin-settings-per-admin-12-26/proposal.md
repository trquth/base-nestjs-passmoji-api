# Proposal

## Why
Settings › Admin account says "Only affects your own sign-in to Passmoji Admin." Its two controls, "Sign out after inactivity" and "Make a new admin passcode", must act on the calling admin now that there are several admins. Today they change one global value and one shared passcode. Settings as a whole is also owner-only by role.

## What Changes
- `PUT /api/admin/settings/session` stores the inactivity setting on the **calling admin**. `GET /api/admin/settings` returns the caller's value as `sessionInactivity`.
- The guard's idle check uses the inactivity setting of the admin who owns the session.
- `POST /api/admin/settings/admin-passcode` rotates the **caller's** passcode and signs out only the caller's other sessions. Other admins are not affected.
- All `/api/admin/settings*` routes are owner-only. The token lifetime and auto-block rules stay global.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `admin-settings`: session timeout and passcode rotation are per admin, and settings routes are owner-only.

## Impact
- Depends on: `feat-admin-accounts-12-26`, `refactor-http-contract-12-26`.
- Code: `src/services/settings.service.ts`, `src/services/admin-login-session.service.ts` (`rotatePasscode`), `src/common/auth/jwt-auth.guard.ts`, `src/repositories/settings.repository.ts`.
- Design views: Settings 1, 2 (confirm), 3 (shown once).
