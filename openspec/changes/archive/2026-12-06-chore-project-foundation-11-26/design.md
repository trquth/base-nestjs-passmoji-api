## Context

Source of truth: the Passmoji admin design artifact (Login, Users, Apps, Security, Settings screens). Layout follows `base-nestjs-piclingo-api`: NestJS, pnpm, one module per capability.

## Decisions

- **Structure**: `src/{auth,users,tokens,apps,security,settings,common}`; controller -> service -> repository.
- **Token**: 20 distinct emojis from a fixed 30-emoji set, chosen with a cryptographic RNG. Stored hashed (SHA-256 pre-hash then bcrypt, as in the Piclingo API); returned in plain form once.
- **Secrets**: client secret `pm_sk_<32 hex>`, admin passcode and tokens are shown once, then only hashes exist.
- **Errors**: HTTP status plus a stable error `code`; validation messages match the spec scenario text.
- **Stack**: PostgreSQL, class-validator DTOs, JWT access and refresh tokens, Jest.
- **Prefix**: `/api`, admin endpoints under `/api/admin/*`.

## Risks

- Passcode uniqueness: a passcode that identifies a user without an email means two users must never share a token.
- The design does not define REST paths or bodies; those in the specs are proposals.
- Settings "Token format" has no visible options in the design (TBD).
