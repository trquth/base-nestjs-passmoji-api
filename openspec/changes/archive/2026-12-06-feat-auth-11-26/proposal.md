## Why

A user signs in to a client app with one passcode, with failed attempts counted per IP.

## What Changes

- `POST /api/auth/signin` checks the passcode against the user's active token and the app's enabled state.
- Wrong passcodes report attempts left; blocked IPs are refused first.

## Capabilities

- `auth` (new, plain name).

## Depends on

`feat-user-management-11-26`, `feat-app-registration-11-26`, `feat-ip-blocking-11-26`.
