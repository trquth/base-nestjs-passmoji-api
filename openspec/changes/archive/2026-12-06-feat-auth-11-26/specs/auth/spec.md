# Spec Delta

## Purpose
Sign users in to client apps with a Passmoji token.

## ADDED Requirements

### Requirement: Passcode sign-in to a client app
The system SHALL accept a passcode for a given client app and, if the passcode matches the user's active, unexpired token and the user is assigned to that app, return an authorization result that redirects back to the app's registered redirect URI.

#### Scenario: Valid passcode
- **WHEN** `POST /api/auth/signin` is called with `clientId` and a passcode equal to a user's active token
- **THEN** the response is 200 with the redirect target and the app's display text ("Taking you back to <app>…")

#### Scenario: Whitespace in pasted passcode
- **WHEN** the passcode contains spaces or line breaks
- **THEN** whitespace is stripped before comparison

#### Scenario: Wrong or expired passcode
- **WHEN** the passcode matches no active token
- **THEN** the response is 401 with "That passcode is wrong or has expired." and the number of attempts left before sign-in is paused

#### Scenario: User not assigned to app
- **WHEN** the token is valid but the user is not assigned to the app
- **THEN** the response is 401 as for a wrong passcode

#### Scenario: App sign-in turned off
- **WHEN** the client app is disabled
- **THEN** the response is 403 and no passcode check is performed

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
