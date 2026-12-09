# Tasks

## 1. Own-account settings for both roles
- [ ] 1.1 `SettingsController`: keep `@Roles('owner')` on the class; add `@Roles('owner', 'admin')` on `saveSession` and `rotatePasscode`
- [ ] 1.2 `SettingsService.getOwn(adminId)` returns `{ sessionInactivity }`; `AdminsController` `@Roles('owner', 'admin') @Get('me/settings')` calls it
- [ ] 1.3 Tests in `test/settings/settings.spec.ts`:
  - an `admin` can call `GET /admin/me/settings`, `PUT /admin/settings/session` and `POST /admin/settings/admin-passcode`, and each acts only on that admin;
  - an `admin` still gets 403 `ADMIN_ROLE_REQUIRED` on `GET /admin/settings`, `PUT /admin/settings/tokens` and `PUT /admin/settings/auto-block`
- [ ] 1.4 Integration: add `GET /admin/me/settings` to `test/integration/api.e2e.spec.ts`

## 2. Finish
- [ ] 2.1 Docs: the routes table and roles in `docs/architecture.md`, and the README routes
- [ ] 2.2 `pnpm build && pnpm lint && pnpm test`
