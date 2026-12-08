# auth Specification

## Purpose
Sign users in to client apps with a Passmoji token.

## Requirements

### Requirement: Passcode sign-in to a client app
The system SHALL accept an email and a passcode for a given client app. If the email belongs to a user whose active, unexpired token equals the passcode and who is assigned to that app, it SHALL return a result that redirects back to the app's registered redirect URI. The system SHALL run exactly one passcode comparison per request and SHALL answer every mismatch identically.

#### Scenario: Valid passcode
- **WHEN** `POST /api/auth/signin` is called with `clientId`, a user's email (any letter case) and a passcode equal to that user's active token
- **THEN** the answer is 200 with `data: { redirectUri, message: "Taking you back to <app>…", user }`, where `user` holds only the fields the app's scopes allow

#### Scenario: Whitespace in pasted passcode
- **WHEN** the passcode contains spaces or line breaks
- **THEN** whitespace is stripped before comparison

#### Scenario: Wrong or expired passcode
- **WHEN** the email matches no user, or the passcode is not that user's active unexpired token
- **THEN** the answer is 401 `INVALID_CREDENTIALS` "That email and passcode don't match, or the passcode has expired." with `attemptsLeft`

#### Scenario: Another user's token
- **WHEN** the passcode is user B's active token but the email is user A's
- **THEN** the answer is 401 `INVALID_CREDENTIALS`, as for a wrong passcode

#### Scenario: User not assigned to app
- **WHEN** the email and token match but the user is not assigned to the app
- **THEN** the answer is 401 `INVALID_CREDENTIALS`, as for a wrong passcode

#### Scenario: Invalid email format
- **WHEN** the email is not a full address
- **THEN** the answer is 422 `VALIDATION_ERROR` "Enter a full email address, like name@example.com." and no attempt is counted

#### Scenario: App sign-in turned off
- **WHEN** the client app is disabled
- **THEN** the answer is 403 `FORBIDDEN` and no passcode check runs

### Requirement: Blocked IP cannot sign in
The system SHALL refuse sign-in from an IP in `temp` or `perm` block state before checking the passcode.

#### Scenario: Temporarily blocked
- **WHEN** a blocked IP submits any passcode
- **THEN** the response is 429 with "Sign-in is paused for a while" and the time left

#### Scenario: Trusted IP
- **WHEN** a trusted IP submits wrong passcodes
- **THEN** failures are not counted and the IP is never blocked

### Requirement: Failed attempts feed security
Each wrong passcode SHALL record a failed attempt for the caller's IP (see `ip-blocking`). Success SHALL reset that IP's failure count.

#### Scenario: Attempts left
- **WHEN** a wrong passcode is entered and the limit is 5
- **THEN** the error reports 4 attempts left, and at 0 left the IP becomes blocked
