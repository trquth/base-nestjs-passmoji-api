# Spec Delta

## Purpose
Let every admin manage their own account settings (inactivity timeout and passcode), and keep the system-wide settings owner-only.

## ADDED Requirements

### Requirement: Own account settings
The system SHALL return the calling admin's own account settings to both roles.

#### Scenario: Read own settings
- **WHEN** an `owner` or `admin` calls `GET /api/admin/me/settings`
- **THEN** the answer is 200 with `{ sessionInactivity }` for the caller only (`15m`, `30m`, `1h` or `never`)

#### Scenario: Signed out
- **WHEN** the call has no valid session
- **THEN** the answer is 401 `UNAUTHORIZED`

## MODIFIED Requirements

### Requirement: Admin session timeout
The system SHALL store each admin's own inactivity sign-out: 15 minutes, 30 minutes, 1 hour or never (default 30 minutes). It SHALL affect only that admin's sessions. Both `owner` and `admin` SHALL be able to change their own.

#### Scenario: Save own timeout
- **WHEN** an `owner` or `admin` sends `PUT /api/admin/settings/session` with `inactivity: "15m"`
- **THEN** the answer is 200 "Admin account settings saved." and only the caller's `sessionInactivity` becomes `15m`

#### Scenario: Inactivity
- **WHEN** an admin's session is idle longer than that admin's setting
- **THEN** the session is invalidated and the next call answers 401 `UNAUTHORIZED` "You were signed out after being away. Sign in again."

#### Scenario: Another admin's setting
- **WHEN** admin A has `15m` and admin B has `never`, and both are idle for 20 minutes
- **THEN** A's next call answers 401 and B's succeeds

### Requirement: Rotate admin passcode
The system SHALL, after confirmation, generate a new 20-emoji passcode for the calling admin (`owner` or `admin`). It SHALL invalidate their old passcode immediately, keep the current device signed in, sign out that admin's other devices, and return the new passcode once. Other admins SHALL NOT be affected.

#### Scenario: Confirmed rotation
- **WHEN** an `owner` or `admin` calls `POST /api/admin/settings/admin-passcode` with `confirm: true`
- **THEN** the answer is 200 with the new passcode once, the caller's old passcode stops working, and the caller's other sessions end
- **AND** other admins' sessions and passcodes keep working

#### Scenario: Not confirmed
- **WHEN** `confirm` is missing or false
- **THEN** the answer is 422 `VALIDATION_ERROR` and nothing changes

### Requirement: Settings are owner-only
The system SHALL allow only owners to read the settings page data and to change the system-wide settings (token lifetime and auto-block rules). An admin's own account settings are covered by "Own account settings", "Admin session timeout" and "Rotate admin passcode".

#### Scenario: Admin role
- **WHEN** an `admin` calls `GET /api/admin/settings`, `PUT /api/admin/settings/tokens` or `PUT /api/admin/settings/auto-block`
- **THEN** the answer is 403 `ADMIN_ROLE_REQUIRED`
