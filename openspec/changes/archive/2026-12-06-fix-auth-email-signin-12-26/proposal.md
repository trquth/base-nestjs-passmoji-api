# Proposal

## Why
The design's sign-in page (Login 1–5, phone 7) asks for **Email** ("The email on your Passmoji account.") and **Passcode**, and its error reads "That email and passcode don't match, or the passcode has expired. N attempts left before sign-in is paused for 15 minutes." The API takes only `{ clientId, passcode }` and compares the passcode with bcrypt against every active token. That costs one bcrypt compare per active user, and it only works if no two users ever share a token, a risk the foundation design noted.

## What Changes
- `POST /api/auth/signin` takes `{ clientId, email, passcode }`.
- The user is found by email, ignoring case. Exactly one bcrypt comparison runs against that user's live token, or against a dummy hash when there is no user or no live token.
- Wrong email, wrong or expired passcode, revoked token, and a user without access to the app all give the same 401 answer.
- App lookup, the disabled-app check (403 before any passcode check), the IP block check, attempt counting and the success response are unchanged.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `auth`: client-app sign-in takes the user's email with the passcode.

## Impact
- Code: `src/dtos/auth.dto.ts`, `src/services/auth.service.ts`, `src/repositories/users.repository.ts` (`findByEmailWithLiveToken`).
- Clients: every app's sign-in page (and the admin's end-user `/login`) sends `email`. This breaks old clients that send only a passcode, which answer 422.
- Design views: Login 1–5 and 7.
