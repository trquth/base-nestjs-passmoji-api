# Spec Delta

## Purpose
Give the app name length rule its own user-visible message.

## MODIFIED Requirements

### Requirement: Add app
The system SHALL create an app from `name` (at most 60 characters), `platform` (default `Web`), `redirectUri` and `scopes`, generating a client ID and a client secret.

#### Scenario: Success
- **WHEN** `POST /api/admin/apps` is valid
- **THEN** the app is created enabled, with client ID `pm_<slug>_<6 hex>` and secret `pm_sk_<32 hex>` returned once ("save its secret")

#### Scenario: Missing name
- **WHEN** name is empty
- **THEN** 422 "Enter the app name."

#### Scenario: Name too long
- **WHEN** name has more than 60 characters
- **THEN** 422 `VALIDATION_ERROR` with `details: [{ field: "name", issue: "Use 60 characters or fewer." }]`

#### Scenario: Duplicate name
- **WHEN** the name matches an existing app, ignoring case
- **THEN** 422 "An app with this name already exists."

#### Scenario: Unsafe redirect
- **WHEN** the redirect URI starts with `http://` or is not `scheme://...`
- **THEN** 422 "Use an https:// address or the app's own scheme. Plain http:// is not safe."

#### Scenario: No scopes
- **WHEN** no scope is chosen
- **THEN** 422 "Pick at least one thing the app can read."
