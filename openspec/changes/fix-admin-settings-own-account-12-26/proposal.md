# Proposal

## Why
Settings › Admin account says "Only affects your own sign-in to Passmoji Admin." Its two controls act only on the caller: "Sign out after inactivity" and "Make a new admin passcode". But every `/api/admin/settings*` route is owner-only, so an admin with the `admin` role can never change their own timeout or replace their own passcode. They can't even see the timeout. The admin app's Settings page needs a reduced view for that role.

## What Changes
- `PUT /api/admin/settings/session` and `POST /api/admin/settings/admin-passcode` are open to `owner` and `admin`. Both still act only on the caller.
- New `GET /api/admin/me/settings` (both roles) returns the caller's own account settings: `{ sessionInactivity }`.
- `GET /api/admin/settings`, `PUT /api/admin/settings/tokens` and `PUT /api/admin/settings/auto-block` stay owner-only. They hold the system-wide rules.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `admin-settings`: own-account settings are reachable by both roles, and the system-wide settings stay owner-only.

## Impact
- Code:
  - `src/controllers/settings.controller.ts`: `@Roles('owner', 'admin')` on `saveSession` and `rotatePasscode`.
  - `src/controllers/admins.controller.ts`: `GET /admin/me/settings`.
  - `src/services/settings.service.ts`: `getOwn(adminId)`.
- ErrorCode: none new.
- Docs: the routes table and the roles paragraph in `docs/architecture.md`, and the README routes.
- Admin client: the Settings page shows Admin-role users only "Admin account". See `feat-admin-settings-12-26` in `base-react-passmoji-admin`.
- Design views: Settings 1 (Admin account section), 2 and 3 (new passcode, confirm and shown once).
