# token-email Specification

## Purpose
Email one-time user tokens and new admin passcodes to the person, without keeping the plaintext longer than needed.

## Requirements

### Requirement: Email a user token
The system SHALL email a just-generated user token to the user's address, with the 20 emojis, the apps they can sign in to and the expiry, and SHALL record a masked entry in the token log.

#### Scenario: Sent by email
- **WHEN** an admin calls `POST /api/admin/users/:id/tokens/send` with `channel: "email"` within 10 minutes of generating the token
- **THEN** the answer is 200 "Token sent to <email>."
- **AND** one email with subject "Your Passmoji passcode" goes to the user's address
- **AND** `GET /api/admin/token-log` shows the entry with only the first 3 emojis followed by `•••`

#### Scenario: Plaintext no longer held
- **WHEN** send is called more than 10 minutes after generation, after a successful send, or after the token was revoked or replaced
- **THEN** the answer is 409 "Generate a token first."

#### Scenario: Mail server fails
- **WHEN** the mail transport throws
- **THEN** the answer is 502 `MAIL_FAILED` "We couldn't send the email. Copy the token instead."
- **AND** the token still works for sign-in and can be sent again while held

### Requirement: Email a new admin passcode
The system SHALL let an owner email a just-generated admin passcode to that admin, with the role and the Passmoji Admin sign-in link.

#### Scenario: Sent
- **WHEN** an owner calls `POST /api/admin/admins/:id/passcode/send` within 10 minutes of adding that admin
- **THEN** the answer is 200 "Passcode sent to <email>." and one email goes to the admin's address

#### Scenario: Admin role
- **WHEN** an `admin` calls it
- **THEN** the answer is 403 `ADMIN_ROLE_REQUIRED`

### Requirement: Codes never logged
The system SHALL NOT write a token or passcode to logs, the token log or error messages.

#### Scenario: Dev transport
- **WHEN** no `SMTP_HOST` is set and a token is sent
- **THEN** the server log shows "mail queued to <email>" and no emoji of the token
