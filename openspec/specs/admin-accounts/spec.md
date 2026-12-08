# admin-accounts Specification

## Purpose
Manage who can use Passmoji Admin: named admins with their own passcodes, in two roles, with access changes confirmed by the owner's passcode.

## Requirements

### Requirement: Current admin
The system SHALL return the signed-in admin's identity.

#### Scenario: Me
- **WHEN** a signed-in admin calls `GET /api/admin/me`
- **THEN** the answer is 200 with `data: { id, name, email, role }`

### Requirement: Roles
The system SHALL support the roles `owner` and `admin`. An `owner` SHALL reach every admin route. An `admin` SHALL reach only `GET /api/admin/me`, `/api/admin/users` and its sub-routes, `GET /api/admin/apps/options` and `POST /api/auth/signout`.

#### Scenario: Admin opens apps
- **WHEN** an `admin` calls `GET /api/admin/apps`, `GET /api/admin/security/ips` or `GET /api/admin/settings`
- **THEN** the answer is 403 `ADMIN_ROLE_REQUIRED`

#### Scenario: Admin manages users
- **WHEN** an `admin` calls `POST /api/admin/users/:id/tokens`
- **THEN** the answer is 201, as for an owner

#### Scenario: App names for user assignment
- **WHEN** an `admin` calls `GET /api/admin/apps/options`
- **THEN** the answer is 200 with `[{ id, name, letter }]` and no client ID, secret or redirect address

### Requirement: List admins
The system SHALL let an owner list admins with name, email, role and last sign-in, marking the caller with `you: true`.

#### Scenario: List
- **WHEN** an owner calls `GET /api/admin/admins`
- **THEN** the answer is 200 with one row per admin, and the caller's row has `you: true`

### Requirement: Add admin
The system SHALL let an owner add an admin from `name`, `email`, `role` and the owner's own passcode, generating a 20-emoji admin passcode returned once.

#### Scenario: Added
- **WHEN** an owner sends `POST /api/admin/admins` with a valid name, a new email, role `admin` and their correct passcode
- **THEN** the answer is 201 with `data: { admin, passcode }` where `passcode` has 20 distinct emojis from the set
- **AND** the new admin can sign in with that email and passcode

#### Scenario: Wrong owner passcode
- **WHEN** `ownerPasscode` is wrong
- **THEN** the answer is 401 `INVALID_CREDENTIALS`, no admin is created, and a failed attempt is recorded for the caller's IP under "Passmoji Admin"

#### Scenario: Email already an admin
- **WHEN** the email matches an existing admin, ignoring case
- **THEN** the answer is 422 `EMAIL_TAKEN` "An admin with this email already exists."

#### Scenario: Invalid input
- **WHEN** the name is empty or the email is invalid
- **THEN** the answer is 422 `VALIDATION_ERROR` with "Enter a name." or "Enter a valid email address." in `details`

### Requirement: Remove admin
The system SHALL let an owner remove another admin after re-entering their own passcode. The removed admin SHALL be signed out at once, and their admin passcode SHALL stop working. A Passmoji user with the same email SHALL be unaffected.

#### Scenario: Removed
- **WHEN** an owner sends `DELETE /api/admin/admins/:id` for another admin with their correct `ownerPasscode`
- **THEN** the answer is 204, and that admin's next request answers 401 `UNAUTHORIZED`

#### Scenario: Remove yourself
- **WHEN** the target is the caller
- **THEN** the answer is 422 `CANNOT_REMOVE_SELF` "You can't remove yourself."

#### Scenario: Unknown admin
- **WHEN** the id matches no admin
- **THEN** the answer is 404 `ADMIN_NOT_FOUND`

### Requirement: First owner
The system SHALL create the first owner only through `pnpm db:create-admin`, which prints the generated passcode once.

#### Scenario: Fresh database
- **WHEN** `pnpm db:create-admin --name "Linh" --email linh@example.com` runs on a database with no admins
- **THEN** an owner is created and its passcode is printed once, never logged
