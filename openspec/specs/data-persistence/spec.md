# data-persistence Specification

## Purpose
Store all Passmoji state in PostgreSQL through versioned migrations, so nothing is lost on restart.

## Requirements

### Requirement: Durable storage
The system SHALL persist admins, admin sessions, users, app assignments, tokens, apps, IP records, failed attempts, settings and the token log in PostgreSQL.

#### Scenario: Restart keeps data
- **WHEN** an admin creates a user, generates a token and changes the token lifetime, and the server then restarts
- **THEN** `GET /api/admin/users` still lists the user with state `active`
- **AND** `GET /api/admin/settings` returns the changed lifetime

#### Scenario: Missing database URL
- **WHEN** the server starts without `DATABASE_URL`
- **THEN** it exits at boot with a message naming `DATABASE_URL`, before listening

### Requirement: Versioned migrations
The system SHALL change the schema only through migrations in `src/database/migrations/`, with `synchronize` off. Every migration SHALL have a working `down`.

#### Scenario: Migrate and revert
- **WHEN** `pnpm db:migrate` runs on an empty database and then `pnpm db:revert` runs once per migration
- **THEN** both succeed and the schema is empty again

### Requirement: Secrets stored as hashes only
The system SHALL store user tokens, client secrets and admin passcodes only as hashes (SHA-256 pre-hash, then bcrypt). No table SHALL contain them in plain form.

#### Scenario: Token row
- **WHEN** `POST /api/admin/users/:id/tokens` returns a token
- **THEN** the `user_tokens` row holds a bcrypt hash that does not contain any of the 20 emojis

### Requirement: One live token per user
The system SHALL keep at most one non-revoked token row per user, enforced by the database.

#### Scenario: Replace token
- **WHEN** a second token is generated for a user with an active token
- **THEN** the old row is marked revoked in the same transaction as the insert, and the response has `replaced: true`

### Requirement: Isolated integration tests
The integration test suite SHALL run each test file in its own schema and drop it afterwards.

#### Scenario: Parallel files
- **WHEN** two integration files run at the same time
- **THEN** neither sees the other's rows, and no `it_*` schema remains after the run
