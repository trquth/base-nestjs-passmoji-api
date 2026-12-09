# Tasks

## 1. Name length message
- [ ] 1.1 `CreateAppDto.name`: `@MaxLength(60, { message: 'Use 60 characters or fewer.' })`
- [ ] 1.2 Test in `test/apps/apps.spec.ts`: a 61-character name answers 422 `VALIDATION_ERROR` with `details: [{ field: 'name', issue: 'Use 60 characters or fewer.' }]`, and a 60-character name is accepted

## 2. Finish
- [ ] 2.1 Docs: none (no route, env or rule change)
- [ ] 2.2 `pnpm build && pnpm lint && pnpm test`
