# Proposal

## Why
The design's "Send by email" buttons (Users 5 "Token generated", Users 6 "New token replaces old", Settings 6 "Admin passcode shown once") are meant to deliver the code to the person. Today `token-delivery.ts` is an in-memory stand-in that only writes the token log. The plaintext waits in memory with no time limit until it is sent.

## What Changes
- Add `MailService` on nodemailer:
  - SMTP settings from `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`.
  - With no `SMTP_HOST` (dev, tests), a JSON transport keeps the messages in memory for tests and logs only "mail queued to <email>", never the code.
- `POST /api/admin/users/:id/tokens/send` with `channel: "email"` emails the token:
  - Subject "Your Passmoji passcode"; body with the 20 emojis, the apps, the expiry and "Paste it exactly as you received it."
  - `inapp` has no provider yet: it is recorded in the token log only, as before.
- Add `POST /api/admin/admins/:id/passcode/send` (owner only), which emails a just-generated admin passcode with the admin sign-in link.
- The plaintext token or passcode is held in memory only until it is sent or for 10 minutes, whichever comes first. After that, send answers 409 "Generate a token first."
- On a mail failure, answer 502 `MAIL_FAILED` "We couldn't send the email. Copy the token instead." The token stays valid and still sendable while held.
- The token log stays masked (first 3 emojis + `•••`).

## Capabilities

### New Capabilities
- `token-email`: delivering one-time tokens and admin passcodes by email.

### Modified Capabilities
None. `user-management` "Send token" already requires delivery and a masked log; this change implements the email channel behind it.

## Impact
- Depends on: `feat-admin-accounts-12-26` (admin passcode send).
- Code: new `src/services/mail.service.ts`, replaces `src/services/token-delivery.ts`; `users.controller.ts`, `admins.controller.ts`.
- Dependencies: `nodemailer` (exact pin).
- Env: `SMTP_*`, `MAIL_FROM`, `ADMIN_URL` (link in the admin email).
- ErrorCode: `MAIL_FAILED`.
