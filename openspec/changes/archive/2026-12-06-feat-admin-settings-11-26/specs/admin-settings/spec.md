# Spec Delta

## Purpose
Configure token lifetime, auto-block rules and admin session behavior, and rotate the admin passcode. Each settings section saves on its own.

## ADDED Requirements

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
The system SHALL store the admin's inactivity sign-out: 15 minutes, 30 minutes, 1 hour or never. It affects only the admin's own sign-in to Passmoji Admin.

#### Scenario: Inactivity
- **WHEN** an admin session is idle longer than the setting
- **THEN** the session is invalidated and the next call returns 401

### Requirement: Rotate admin passcode
The system SHALL generate a new 20-emoji admin passcode after confirmation, invalidate the old one immediately, keep the current device signed in, sign out all other devices, and return the new passcode once.

#### Scenario: Confirmed rotation
- **WHEN** `POST /api/admin/settings/admin-passcode` is called with `confirm: true`
- **THEN** a new passcode is returned once, the old one stops working, and other admin sessions are ended

#### Scenario: Not confirmed
- **WHEN** `confirm` is missing or false
- **THEN** 422 and nothing changes
