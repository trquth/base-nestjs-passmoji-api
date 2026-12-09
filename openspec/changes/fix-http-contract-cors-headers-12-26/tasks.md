# Tasks

## 1. Expose Retry-After
- [ ] 1.1 `configureApp`: `enableCors({ origin, exposedHeaders: ['Retry-After'], ... })`
- [ ] 1.2 Test in `test/http/http-contract.spec.ts`: a request from a listed origin gets `Access-Control-Expose-Headers` including `Retry-After`, and a request from another origin does not

## 2. Finish
- [ ] 2.1 Docs: the CORS line in `docs/architecture.md`
- [ ] 2.2 `pnpm build && pnpm lint && pnpm test`
