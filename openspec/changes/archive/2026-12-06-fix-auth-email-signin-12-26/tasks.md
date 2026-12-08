# Tasks

## 1. Sign-in by email
- [x] 1.1 Add `email` to `SignInDto` (trimmed, lower-cased, valid format → "Enter a full email address, like name@example.com.")
- [x] 1.2 `AuthService.signIn`: look up by email, one bcrypt compare (dummy hash when no live token), check app assignment, and give the same failure for every mismatch
- [x] 1.3 Change the failure message to "That email and passcode don't match, or the passcode has expired." (`WRONG_PASSCODE`)
- [x] 1.4 Tests: success; wrong email; right email with wrong passcode; another user's passcode with this email; expired; revoked; not assigned; disabled app 403; blocked IP 429; trusted IP never blocked
- [x] 1.5 Docs: `README.md` route table
- [x] 1.6 `pnpm build && pnpm lint && pnpm test`
