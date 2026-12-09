# Database

PostgreSQL (Neon in production) through TypeORM 1.x. `synchronize` is always off: migrations own the schema.

## Conventions

- UUID primary keys (except `ip_records.ip` and the single `settings` row), snake_case columns, `timestamptz` times.
- Constraint and index names are explicit: `pk_`, `fk_`, `uq_`, `ix_`, `ck_`.
- Emails are stored lower-cased (`ck_*_email_lower`).
- Tokens, client secrets and admin passcodes are stored only as SHA-256 pre-hash + bcrypt.

## Tables

| Table | Notes |
|---|---|
| `admins` | name, email (unique), role (`owner`/`admin`), passcode hash, own inactivity, last sign-in |
| `admin_sessions` | FK to admins, `ON DELETE CASCADE` |
| `users` | email unique |
| `user_apps` | user ↔ app; no FK to apps, so removing an app keeps assignments |
| `user_tokens` | partial unique index `uq_user_tokens_live`: at most one non-revoked token per user |
| `apps` | name unique ignoring case, client ID unique |
| `ip_records` | failure count, window, apps tried, block state per IP |
| `settings` | single row `id = 1`: token lifetime and auto-block rules |
| `token_deliveries` | the sent-token log, masked |

## Migrations

In `src/database/migrations/`, listed in order in `migrations/index.ts`, each with a working `down`:

1. `Init1796600000000`: every table, one admin passcode.
2. `AdminAccounts1796600100000`: admin name, email, role. An existing admin row becomes the owner with the email in `ADMIN_EMAIL` (required only then).
3. `AdminInactivity1796600200000`: inactivity moves from `settings` to each admin.

Commands (they build `dist/` first if needed; writes to a non-local host ask for confirmation, and with no terminal (CI, Claude Code's `!`) they stop unless given `--yes` or `DB_YES=1`):

```
pnpm db:migrate              # run pending migrations
pnpm db:status               # show what ran
pnpm db:revert               # undo the last one
pnpm db:generate <Name>      # from entity changes; review before committing
pnpm db:create <Name>        # empty migration
pnpm db:create-admin --name "Linh" --email linh@example.com [--role owner|admin] [--reset]
```

## Tests

- `pnpm test:unit`: no database (in-memory repositories).
- `pnpm test:integration`: real Postgres. Uses `TEST_DATABASE_URL` when set; otherwise an in-process PGlite served over the Postgres protocol for the run. Each file gets its own `it_*` schema built by the real migrations, dropped afterwards (`pnpm test:integration:keep` keeps it). Files run one at a time because PGlite has a single session.
