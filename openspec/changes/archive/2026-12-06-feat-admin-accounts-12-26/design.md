# Design

## Context
Today one passcode hash sits in `admin-credential.repository.ts` and sessions carry no identity. The design names each admin, shows "(you)", and splits access by role.

## Decisions
- **Identity by email.** An admin signs in with email + passcode. Passcodes therefore need not be unique across admins (piclingo-api has to enforce `PASSCODE_TAKEN` because it signs in by passcode alone; Passmoji does not).
- **Hashing** stays as today: the 20-emoji string is SHA-256 pre-hashed, then bcrypt-hashed (`common/auth/hash.ts`, cost `BCRYPT_COST`).
- **Owner re-entry of the passcode** on add and remove ("Only the owner can change who has admin access."). A stolen or unattended owner session alone cannot grant access. A wrong `ownerPasscode` counts as a failed attempt for the caller's IP under the app name "Passmoji Admin", so it falls under the same auto-block rules.
- **Removing yourself is refused.** The caller is always an owner, so this alone guarantees that at least one owner remains. No separate "last owner" check is needed.
- **Role check is declarative**: `@Roles('owner')` at class level on the Apps, Security, Settings and Admins controllers; `@Roles('owner','admin')` on Users, `/admin/me` and `/admin/apps/options`.
- **Removing an admin** deletes their sessions in the same transaction. If the same email is also a Passmoji user, that user and their tokens are untouched ("If they also use your apps as a user, that account and its tokens keep working.").

## Migration
The migration converts the existing single credential row into an owner with the email `ADMIN_EMAIL` (required only when that row exists), so a deployed instance keeps working. Fresh databases use `pnpm db:create-admin`.

## Open Questions
- Recovering a lost owner passcode: the design links "[How to recover the admin passcode]". For now the answer is `pnpm db:create-admin --reset --email <e>`, documented in `README.md`.
