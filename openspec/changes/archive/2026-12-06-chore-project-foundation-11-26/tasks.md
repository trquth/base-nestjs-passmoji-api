## 1. Scaffold

- [x] 1.1 `nest new`, pnpm, strict TypeScript, lint, Jest; `/api` prefix (Vitest, oxlint as in Piclingo)
- [x] 1.2 Config module, global validation pipe (422), exception filter with stable error codes
- [x] 1.3 ~~PostgreSQL schema and migrations~~ superseded by `chore-data-persistence-12-26` (repositories stayed in-memory in this change)

## 2. Security core

- [x] 2.1 Emoji set constant and crypto-random 20-of-30 generator
- [x] 2.2 Hashing for tokens, client secrets and the admin passcode (SHA-256 pre-hash, bcrypt)
