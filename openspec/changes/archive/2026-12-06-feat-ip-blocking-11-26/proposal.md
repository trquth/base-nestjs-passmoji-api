## Why

Wrong passcodes must be tracked per IP so abusive addresses are paused, and admins can override by hand.

## What Changes

- Count failed sign-ins per IP in a rolling window and auto-block with optional escalation.
- Admins trust, block permanently, unblock and list IPs.

## Capabilities

- `ip-blocking` (new, plain name).

## Depends on

`chore-project-foundation-11-26`. Starts with default rules; `feat-admin-settings-11-26` later makes them configurable.
