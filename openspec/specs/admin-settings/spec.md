# admin-settings Specification

## Purpose
Configure token lifetime, auto-block rules and admin session behavior, and rotate the admin passcode. Each settings section saves on its own.

## Requirements

### Requirement: Token settings
The system SHALL store the token lifetime, one of 15 minutes, 1 hour or 24 hours (default 1 hour). A change SHALL apply only to tokens generated afterwards. The design also shows a "Token format" item whose options are TBD.

#### Scenario: Save
- **WHEN** `PUT /api/admin/settings/tokens` has `lifetime` of `15m`, `1h` or `24h`
- **THEN** it is stored, "Token settings saved." is returned, and existing tokens keep their expiry

#### Scenario: Invalid lifetime
- **WHEN** any other value is sent
- **THEN** 422

### Requirement: Auto-block rules
The system SHALL store `attempts` (3, 5 or 10; default 5), `window` in minutes (5, 15 or 60; default 15), `block` in minutes (15, 60 or 1440; default 15) and `escalate` (default on). Rules SHALL apply to new failed attempts only, and trusted IPs SHALL never be blocked.

#### Scenario: Save rules
- **WHEN** `PUT /api/admin/settings/auto-block` has allowed values
- **THEN** the rules are saved and "Auto-block rules saved." is returned

#### Scenario: Invalid value
- **WHEN** a value is outside the allowed options
- **THEN** 422

### Requirement: Admin session timeout
The system SHALL store each admin's own inactivity sign-out: 15 minutes, 30 minutes, 1 hour or never (default 30 minutes). It SHALL affect only that admin's sessions.

#### Scenario: Save own timeout
- **WHEN** an owner sends `PUT /api/admin/settings/session` with `inactivity: "15m"`
- **THEN** the answer is 200 "Admin account settings saved." and only the caller's `sessionInactivity` becomes `15m`

#### Scenario: Inactivity
- **WHEN** an admin's session is idle longer than that admin's setting
- **THEN** the session is invalidated and the next call answers 401 `UNAUTHORIZED` "You were signed out after being away. Sign in again."

#### Scenario: Another admin's setting
- **WHEN** admin A has `15m` and admin B has `never`, and both are idle for 20 minutes
- **THEN** A's next call answers 401 and B's succeeds

### Requirement: Rotate admin passcode
The system SHALL, after confirmation, generate a new 20-emoji passcode for the calling admin, invalidate their old one immediately, keep the current device signed in, sign out that admin's other devices, and return the new passcode once. Other admins SHALL NOT be affected.

#### Scenario: Confirmed rotation
- **WHEN** an owner calls `POST /api/admin/settings/admin-passcode` with `confirm: true`
- **THEN** the answer is 200 with the new passcode once, the caller's old passcode stops working, and the caller's other sessions end
- **AND** other admins' sessions and passcodes keep working

#### Scenario: Not confirmed
- **WHEN** `confirm` is missing or false
- **THEN** the answer is 422 `VALIDATION_ERROR` and nothing changes

### Requirement: Settings are owner-only
The system SHALL allow only owners to read or change settings.

#### Scenario: Admin role
- **WHEN** an `admin` calls `GET /api/admin/settings` or any `PUT /api/admin/settings/*`
- **THEN** the answer is 403 `ADMIN_ROLE_REQUIRED`
