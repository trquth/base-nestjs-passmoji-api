# Tasks

## 1. Soon threshold
- [ ] 1.1 `users.service.ts`: drop "TBD" from the `SOON_MS` comment
- [ ] 1.2 Test in `test/users/users.spec.ts`: with a fake clock, a token with exactly 10 minutes left is `soon: true`, one with 10 minutes and 1 second left is `soon: false`, and revoked or expired users are `soon: false`

## 2. Finish
- [ ] 2.1 Docs: none
- [ ] 2.2 `pnpm build && pnpm lint && pnpm test`
