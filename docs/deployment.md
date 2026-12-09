# Deployment

## Env vars

The server (`main.ts`) reads `.env` from the working directory; variables already set in the environment win. `pnpm db:*` reads `DATABASE_URL` from `.env` too. Tests never read `.env`.

| Name | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string. TLS unless the host is local or `sslmode=disable`. |
| `JWT_SECRET` | yes | 32+ characters. |
| `PORT` | no | default 3000 |
| `NODE_ENV` | no | `production` turns off demo data and hides Swagger by default |
| `CORS_ORIGINS` | no | comma-separated origins allowed to call the API (Passmoji Admin, client web apps) |
| `SWAGGER_ENABLED`, `SWAGGER_USER`, `SWAGGER_PASSWORD` | no | docs in production, behind Basic auth (user and password required when enabled) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | no | email delivery; without `SMTP_HOST` mail is kept in memory and nothing is sent |
| `ADMIN_URL` | no | Passmoji Admin address, used in admin passcode emails |
| `BCRYPT_COST` | no | default 12 |
| `SEED_DEMO` | no | `true` seeds demo data into an empty database (never in production) |
| `ADMIN_EMAIL` | once | only for the `AdminAccounts` migration on a database that already had the single admin passcode |

## Steps

1. `pnpm install --frozen-lockfile && pnpm build`
2. `pnpm db:migrate`
3. First deploy only: `pnpm db:create-admin --name "<name>" --email <email>`; save the printed passcode.
4. `pnpm start:prod`

A lost owner passcode: `pnpm db:create-admin --email <email> --reset` prints a new one and signs that admin out everywhere.
