# user-management Specification

## Purpose
Manage users and their tokens: create, list, search, filter, generate, revoke and send tokens.

## Requirements

### Requirement: Create user
The system SHALL create a user from `name`, `email` and a list of app IDs.

#### Scenario: Success
- **WHEN** `POST /api/admin/users` has a name, a valid unique email and at least one app
- **THEN** the user is created with token state `none`

#### Scenario: Missing name
- **WHEN** the name is empty
- **THEN** 422 "Enter a name."

#### Scenario: Invalid email
- **WHEN** the email does not match `^[^\s@]+@[^\s@]+\.[^\s@]+$`
- **THEN** 422 "Enter a valid email address."

#### Scenario: Duplicate email
- **WHEN** the email matches an existing user, ignoring case
- **THEN** 422 "A user with this email already exists."

#### Scenario: No app
- **WHEN** no app is selected
- **THEN** 422 "Pick at least one app."

#### Scenario: Generate and send on create
- **WHEN** `sendToken` is true
- **THEN** a token is generated and delivered as in "Send token" and returned once in the response

### Requirement: List, search and filter users
The system SHALL list users with optional `q` (case-insensitive match on name or email) and `filter` of `all`, `active`, `revoked` or `none` (none includes expired). The response SHALL include per-filter counts.

#### Scenario: Search with no results
- **WHEN** `q` matches no user
- **THEN** an empty list is returned

#### Scenario: Token state
- **WHEN** users are listed
- **THEN** each has `state` of `active`, `none`, `revoked` or `expired`, and active ones include time to expiry and a `soon` flag for tokens close to expiry (the design shows it on a token with 8 minutes left; the exact threshold is TBD)

### Requirement: Generate token
The system SHALL generate a token of 20 distinct emojis from the 30-emoji set in random order using a cryptographic RNG, and return it once.

#### Scenario: First token
- **WHEN** `POST /api/admin/users/:id/tokens` is called for a user with no token
- **THEN** a token is created with the default expiry (1 hour) and returned in plain form once

#### Scenario: Replace existing token
- **WHEN** the user already has an active token
- **THEN** the old token stops working immediately and the response has `replaced: true`

#### Scenario: Expiry choice
- **WHEN** `expiresIn` is `15m`, `1h` or `24h`
- **THEN** the token expires accordingly; other values return 422

### Requirement: Revoke token
The system SHALL revoke a user's active token.

#### Scenario: Revoke
- **WHEN** `DELETE /api/admin/users/:id/tokens/active` is called
- **THEN** the state becomes `revoked`, sign-in with it fails, and the response message is "Token for <name> revoked."

### Requirement: Send token
The system SHALL deliver a generated token by `email` or `inapp` and record it in the sent log.

#### Scenario: Sent
- **WHEN** `POST /api/admin/users/:id/tokens/send` is called with a channel
- **THEN** the token is delivered, and the log stores user, channel, time, expiry and only the first 3 emojis

#### Scenario: Nothing to send
- **WHEN** the user has no generated token
- **THEN** 409
