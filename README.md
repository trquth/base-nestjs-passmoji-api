# Passmoji API

Passmoji signs people in to client apps (Dicto., Lexigram990, PicLingo...) with a 20-emoji passcode that an admin gives them. This NestJS API serves:

- **Client apps**: `POST /api/auth/signin` with `{ clientId, email, passcode }`.
- **Passmoji Admin** (`../base-react-passmoji-admin`): admins and roles, users and tokens, apps, IP blocking, settings.

Stack: NestJS 12, TypeORM 1 on PostgreSQL (Neon), jose (JWT), bcryptjs, class-validator, nodemailer, Vitest, oxlint. Rules for contributors and AI agents: [CLAUDE.md](CLAUDE.md), [AGENTS.md](AGENTS.md), [docs/](docs/README.md).

## Setup

```bash
nvm use                      # Node 22
pnpm install
cp .env.example .env         # set DATABASE_URL and JWT_SECRET
pnpm db:migrate
pnpm db:create-admin --name "Linh" --email linh@example.com   # first owner; prints the passcode once
pnpm start:dev               # http://localhost:3000/api, docs at /api/docs
```

With `SEED_DEMO=true` an empty database is filled with the design's demo data instead. Sign in as `admin@example.com` (owner) with the passcode in `.env.example`, or `mai.do@example.com` (admin, Users only).

## Commands

| Command | What it does |
|---|---|
| `pnpm start:dev` | Run with watch |
| `pnpm build` / `pnpm start:prod` | Build to `dist/` / run it |
| `pnpm lint` / `pnpm format` | oxlint / prettier |
| `pnpm test` | Unit and integration tests |
| `pnpm test:unit` | Unit tests (in-memory repositories, no database) |
| `pnpm test:integration` | On Postgres: `TEST_DATABASE_URL`, or an in-process PGlite when unset |
| `pnpm test:integration:keep` | Same, keeping each test schema |
| `pnpm db:migrate` / `db:status` / `db:revert` | Migrations (see [docs/database.md](docs/database.md)) |
| `pnpm db:generate <Name>` / `db:create <Name>` | New migration |
| `pnpm db:create-admin --name N --email E [--role owner\|admin] [--reset]` | Create an admin, or reset a lost passcode |

## Env vars

`DATABASE_URL` and `JWT_SECRET` (32+ characters) are required. Optional: `PORT`, `NODE_ENV`, `CORS_ORIGINS`, `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `MAIL_FROM`, `ADMIN_URL`, `SWAGGER_ENABLED` / `SWAGGER_USER` / `SWAGGER_PASSWORD`, `BCRYPT_COST`, `SEED_DEMO`, and `ADMIN_EMAIL` (once, for a database that had the old single admin passcode). The full table is in [docs/deployment.md](docs/deployment.md).

## API

Every success is `{ success: true, data, message, timestamp }`; every failure is `{ success: false, error: { code, message, details? }, timestamp }`. Routes and roles are listed in [docs/architecture.md](docs/architecture.md#routes); the live contract is at `/api/docs`.

Roles: an **owner** can do everything; an **admin** can only manage users and tokens.
