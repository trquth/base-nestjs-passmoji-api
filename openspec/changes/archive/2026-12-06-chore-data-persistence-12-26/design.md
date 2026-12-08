# Design

## Context
Repositories are already classes with async methods, and services depend on them only through those methods. Swapping the storage is therefore a repository-only change, which is the point of this step: no service or controller behaviour changes.

## Tables
| Table | Key columns | Notes |
|---|---|---|
| `admins` | `id`, `passcode_hash`, `created_at` | `feat-admin-accounts-12-26` adds name, email, role and last sign-in; `fix-admin-settings-per-admin-12-26` adds inactivity. |
| `admin_sessions` | `id`, `admin_id` FK cascade, `created_at`, `last_seen_at` | |
| `users` | `id`, `email` (unique, lower-cased), `name`, `created_at` | |
| `user_apps` | `user_id` FK cascade, `app_id` | No FK to `apps`, so removing an app keeps assignments, as today. |
| `user_tokens` | `id`, `user_id` FK cascade, `hash`, `expires_at`, `revoked_at`, `created_at` | At most one non-revoked row per user (partial unique index). |
| `apps` | `id`, `name` (unique, case-insensitive), `platform`, `redirect_uri`, `scopes` text[], `client_id` (unique), `secret_hash`, `enabled` | |
| `ip_records` | `ip` PK, `state`, `fails`, `window_start`, `last_attempt_at`, `apps` text[], `block_count`, `blocked_until`, `note` | Failures are counted here per window, as before; no separate attempts table. |
| `settings` | single row `id = 1` (`ck_settings_single_row`) | token lifetime, auto-block rules, session inactivity (moved to admins later) |
| `token_deliveries` | `id`, `user_id`, `channel`, `masked`, `sent_at`, `expires_at` | Only the first 3 emojis are stored. |

## Decisions
- **Hashes only.** Tokens, client secrets and passcodes are stored only as SHA-256 pre-hash + bcrypt. No column ever holds plaintext.
- **The unsent plaintext token** stays in process memory, as it does today, and never goes to the database. `feat-token-email-12-26` bounds how long it is kept.
- **Integration isolation.** Each test file creates `it_<random>` and runs migrations into it, then drops it in `afterAll`. Run `test:integration:keep` to keep the schema for debugging.
- **Test database.** `TEST_DATABASE_URL` when set; otherwise PGlite behind `@electric-sql/pglite-socket`, started by the integration project's global setup. PGlite has one session shared by every connection, so files run one at a time and each pins `search_path` with `SET` as well as the startup option.

## Risks
- bcrypt work during sign-in already dominates request time, so the database adds little to it.
- Neon cold starts: the pool timeout is set in `db-url.ts`.
