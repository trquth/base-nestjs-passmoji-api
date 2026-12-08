# Tasks

## 1. Sign-in by email
- [x] 1.1 Add `email` to `AdminSignInDto` (lower-cased and trimmed); look up `AdminsRepository.findByEmail`; always run one bcrypt compare
- [x] 1.2 Create the session with `adminId`, call `touchSignIn`, return `admin` with the token
- [x] 1.3 Tests: right email + passcode; wrong passcode; unknown email (same 401 and message); another admin's passcode with this email (401); 429 after the limit
- [x] 1.4 Docs: `README.md` route table
- [x] 1.5 `pnpm build && pnpm lint && pnpm test`
