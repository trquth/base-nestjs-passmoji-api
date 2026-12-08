# AI instructions

- Read [architecture.md](architecture.md) and [coding-standards.md](coding-standards.md) before changing code; follow the OpenSpec workflow in [AGENTS.md](../AGENTS.md).
- **Never log, store or echo a secret**: user tokens, admin passcodes, client secrets, `JWT_SECRET`, SMTP passwords. Store only hashes (`common/auth/hash.ts`). The sent log keeps the first 3 emojis only. Mail logs name the recipient only.
- Plain codes that may still be emailed are held in memory only (`PendingCodesService`, 10 minutes), never in the database.
- Every new failure case gets an `ErrorCode` and a test. A bug fix comes with a test that fails without the fix.
- New table or column: an entity change plus a migration with a working `down`, added to `src/database/migrations/index.ts`; never `synchronize`.
- New repository method: implement it in both the `TypeOrm*` class and the in-memory fake in `src/common/testing/fakes.ts`.
- Update `docs/` and `README.md` in the same task when behaviour, setup or env vars change.
- Done means `pnpm build && pnpm lint && pnpm test` pass.
