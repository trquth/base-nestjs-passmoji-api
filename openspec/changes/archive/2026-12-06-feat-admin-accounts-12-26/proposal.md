# Proposal

## Why
The design (Settings › Admins, Login › Admin sign-in, the sidebar) has several admins, each signing in with an email and their own admin passcode, in two roles:
- **Owner**: "Everything: users, apps, security, settings, and adding or removing admins."
- **Admin**: "Users only: add users, generate and revoke tokens. Can't open Apps, Security or Settings."

Changes to who has admin access are confirmed with the owner's passcode. The API has one shared admin passcode from `ADMIN_PASSCODE`, no notion of who is signed in, and no roles.

## What Changes
- Add admin accounts: `name`, `email` (unique, case-insensitive), `role` (`owner` | `admin`), an own passcode (20 emojis, stored hashed), `lastSignInAt`, and an own inactivity setting.
- `GET /api/admin/me`: the caller's `{ id, name, email, role }`, for the sidebar.
- `GET /api/admin/admins` (owner only): rows `{ id, name, email, role, lastSignInAt, you }`.
- `POST /api/admin/admins` (owner only): `{ name, email, role, ownerPasscode }`. Returns 201 with `{ admin, passcode }`; the passcode is shown once.
- `DELETE /api/admin/admins/:id` (owner only): `{ ownerPasscode }`. Returns 204, and the removed admin's sessions end at once.
- Role rules on every admin route:
  - `admin` may call `/admin/me`, `/admin/users*`, `/admin/apps/options` and `/auth/signout`.
  - Everything else is owner only and answers 403 `ADMIN_ROLE_REQUIRED`.
- `GET /api/admin/apps/options` (both roles): `[{ id, name, letter }]`, so an Admin can assign apps when adding a user without seeing secrets or redirect addresses.
- The first owner comes from `pnpm db:create-admin --name <n> --email <e>`, which prints a generated passcode once. `ADMIN_PASSCODE` is removed. The demo seed creates an owner and an admin.

## Capabilities

### New Capabilities
- `admin-accounts`: the people who can use Passmoji Admin, their roles, and owner-confirmed access changes.

### Modified Capabilities
None here. Email at admin sign-in is `fix-admin-login-session-email-12-26`; per-admin settings are `fix-admin-settings-per-admin-12-26`.

## Impact
- Depends on: `chore-data-persistence-12-26` (`admins` table), `refactor-http-contract-12-26` (`@Roles`, `@CurrentAdmin`).
- Code:
  - New: `src/controllers/admins.controller.ts`, `src/services/admins.service.ts`, `src/repositories/admins.repository.ts`, `src/dtos/admins.dto.ts`.
  - Changed: `src/database/create-admin.ts`, every controller's `@Roles`, `src/config/env.ts` (drop `ADMIN_PASSCODE`).
- ErrorCode: `EMAIL_TAKEN`, `CANNOT_REMOVE_SELF`, `ADMIN_NOT_FOUND`.
- Design views: Settings 4 (Add admin), 5 (confirm with your passcode), 6 (passcode shown once), 7 (Remove admin), and the sidebar admin name.
- Admin client: hide Apps, Security and Settings for the `admin` role, based on `/admin/me`.
