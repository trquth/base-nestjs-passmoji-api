# admin-login-session Specification

## Purpose
Admins sign in to Passmoji Admin with the admin passcode and end their session.

## Requirements

### Requirement: Admin sign-in
The system SHALL let an admin sign in to Passmoji Admin with their email and their own admin passcode, issuing an admin session bound to that admin. The system SHALL run one passcode comparison even when the email is unknown, and SHALL answer wrong email and wrong passcode identically.

#### Scenario: Valid admin passcode
- **WHEN** `POST /api/auth/admin/signin` receives an admin's email (any letter case) and their current passcode
- **THEN** the answer is 200 with `data: { accessToken, expiresIn, admin: { id, name, email, role } }`
- **AND** that admin's `lastSignInAt` is now

#### Scenario: Wrong passcode or unknown email
- **WHEN** the email matches no admin, or the passcode is not that admin's
- **THEN** the answer is 401 `INVALID_CREDENTIALS` "That email and passcode don't match, or the passcode has expired." with `attemptsLeft`
- **AND** a failed attempt is recorded for the IP under "Passmoji Admin"

#### Scenario: Old admin passcode after rotation
- **WHEN** an admin's previous passcode is used after they rotated it
- **THEN** it is rejected as wrong, with the same IP failure rules

#### Scenario: Blocked IP
- **WHEN** the caller's IP is blocked
- **THEN** the answer is 429 `TOO_MANY_ATTEMPTS` with `retryAfterSeconds` (null when blocked permanently), and no passcode check runs

### Requirement: Sign out
The system SHALL end the current admin session on request, on this device only. Users, their tokens and connected apps keep working.

#### Scenario: Sign out
- **WHEN** `POST /api/auth/signout` is called with a session
- **THEN** only that session is invalidated and later calls with it return 401
