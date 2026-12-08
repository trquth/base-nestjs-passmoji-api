## Why

Admins tune token lifetime, auto-block rules and their own session, and can rotate the admin passcode.

## What Changes

- Store token lifetime, auto-block rules and admin inactivity timeout, each saved on its own.
- Rotate the admin passcode, keeping this device signed in and ending others.

## Capabilities

- `admin-settings` (new, plain name).

## Depends on

`feat-admin-login-session-11-26`; feeds `feat-ip-blocking-11-26` and `feat-user-management-11-26`.
