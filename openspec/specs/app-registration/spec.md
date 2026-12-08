# app-registration Specification

## Purpose
Register and manage client apps that sign in through Passmoji.

## Requirements

### Requirement: Add app
The system SHALL create an app from `name`, `platform` (default `Web`), `redirectUri` and `scopes`, generating a client ID and a client secret.

#### Scenario: Success
- **WHEN** `POST /api/admin/apps` is valid
- **THEN** the app is created enabled, with client ID `pm_<slug>_<6 hex>` and secret `pm_sk_<32 hex>` returned once ("save its secret")

#### Scenario: Missing name
- **WHEN** name is empty
- **THEN** 422 "Enter the app name."

#### Scenario: Duplicate name
- **WHEN** the name matches an existing app, ignoring case
- **THEN** 422 "An app with this name already exists."

#### Scenario: Unsafe redirect
- **WHEN** the redirect URI starts with `http://` or is not `scheme://...`
- **THEN** 422 "Use an https:// address or the app's own scheme. Plain http:// is not safe."

#### Scenario: No scopes
- **WHEN** no scope is chosen
- **THEN** 422 "Pick at least one thing the app can read."

### Requirement: Scopes
The system SHALL support scopes `profile` and `email`.

#### Scenario: Unknown scope
- **WHEN** another scope is sent
- **THEN** 422

### Requirement: List apps
The system SHALL list apps with name, platform, client ID, redirect URI, scopes and enabled state. The client secret SHALL NOT be returned.

#### Scenario: No apps
- **WHEN** none exist
- **THEN** an empty list is returned

### Requirement: Rotate secret
The system SHALL generate a new secret and invalidate the old one immediately.

#### Scenario: Rotate
- **WHEN** `POST /api/admin/apps/:id/secret` is called
- **THEN** a new secret is returned once and the old one is rejected on token exchange

### Requirement: Enable and disable sign-in
The system SHALL allow turning sign-in off and on per app.

#### Scenario: Disable
- **WHEN** `PATCH /api/admin/apps/:id` sets `enabled: false`
- **THEN** sign-in to the app fails with 403; users and tokens are kept

### Requirement: Remove app
The system SHALL delete an app, discarding its client ID and secret while keeping users and their tokens.

#### Scenario: Remove
- **WHEN** `DELETE /api/admin/apps/:id` is called
- **THEN** the app is removed, nobody can sign in to it, and assigned users remain
