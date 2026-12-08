# Tasks

## 1. Per-admin settings
- [x] 1.1 Move `sessionInactivity` from the settings row to `admins.inactivity` (migration with `down`, copying the current global value to every admin)
- [x] 1.2 `SettingsService.get(adminId)` and `saveSession(adminId, value)`; guard reads the session admin's inactivity
- [x] 1.3 `rotatePasscode(adminId, sessionId)`: update that admin's hash, delete that admin's other sessions only
- [x] 1.4 `@Roles('owner')` on `SettingsController`
- [x] 1.5 Tests: two admins with different inactivity; rotation leaves the other admin signed in; an `admin` gets 403 on settings
- [x] 1.6 `pnpm build && pnpm lint && pnpm test`
