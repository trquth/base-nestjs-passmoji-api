# Tasks

## 1. Mail
- [x] 1.1 Add `nodemailer`; `MailService.send(to, subject, text, html)` with SMTP or JSON transport; env validation for `SMTP_*`, `MAIL_FROM`, `ADMIN_URL`
- [x] 1.2 Templates: user token (emojis, apps, expiry, paste hint), admin passcode (emojis, role, sign-in link)
- [x] 1.3 `PendingCodesService`: holds plaintext by user or admin id for 10 minutes or until sent; cleared on revoke, replaced on a new token, dropped when an admin is removed

## 2. Routes
- [x] 2.1 Email channel in `UsersService.sendToken`; `MAIL_FAILED` on transport error (code kept)
- [x] 2.2 `POST /admin/admins/:id/passcode/send` (owner) in `AdminsController`
- [x] 2.3 Tests: sent (JSON transport captures one message to the right address with 20 emojis); after 10 minutes → 409; revoked → 409; transport throws → 502 and a retry succeeds; logs never contain the code
- [x] 2.4 Docs: `README.md` and `.env.example` (SMTP)
- [x] 2.5 `pnpm build && pnpm lint && pnpm test`
