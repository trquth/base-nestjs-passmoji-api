# Tasks

## 1. Health
- [x] 1.1 Add `common/version.ts` (reads `package.json` once)
- [x] 1.2 Add `HealthRepository.ping()`, `HealthService.check()` and `@Public() GET /health` in `HealthController`; add `ErrorCode.SERVICE_UNAVAILABLE`
- [x] 1.3 Tests: unit (up and down via a fake), integration `health.e2e.spec.ts`
- [x] 1.4 Docs: `README.md` route table
- [x] 1.5 `pnpm build && pnpm lint && pnpm test`
