# Spec Delta

## Purpose
Admins sign in to Passmoji Admin with the admin passcode and end their session.

## ADDED Requirements

### Requirement: Admin sign-in
The system SHALL let an admin sign in to Passmoji Admin with the admin passcode, issuing an admin session.

#### Scenario: Valid admin passcode
- **WHEN** `POST /api/auth/admin/signin` receives the current admin passcode
- **THEN** an admin session is issued

#### Scenario: Old admin passcode after rotation
- **WHEN** the previous admin passcode is used after rotation
- **THEN** it is rejected as wrong, with the same IP failure rules

### Requirement: Sign out
The system SHALL end the current admin session on request, on this device only. Users, their tokens and connected apps keep working.

#### Scenario: Sign out
- **WHEN** `POST /api/auth/signout` is called with a session
- **THEN** only that session is invalidated and later calls with it return 401
