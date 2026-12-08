## Why

Client apps (Dicto., Lexigram990, PicLingo) must be registered before users or sign-in can reference them.

## What Changes

- Admins add, list, enable/disable, rotate the secret of, and remove client apps.
- Each app gets a client ID and a one-time secret; redirect URIs must be https or the app's own scheme.

## Capabilities

- `app-registration` (new, plain name).

## Depends on

`chore-project-foundation-11-26` only.
