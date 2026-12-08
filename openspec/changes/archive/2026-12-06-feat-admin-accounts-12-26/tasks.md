# Tasks

## 1. Data
- [x] 1.1 Fill the `admins` entity (role, passcode_hash, inactivity, last_sign_in_at) and add migration `AdminAccounts` (convert the single credential using `ADMIN_EMAIL`), with `down`
- [x] 1.2 Add `AdminsRepository`: `findByEmail`, `findById`, `list`, `create` (→ `{result:'ok'|'email_taken'}`), `remove(id)` (sessions go by `ON DELETE CASCADE`), `setPasscodeHash`, `setInactivity`, `touchSignIn`
- [x] 1.3 Add `src/database/create-admin.ts` and `pnpm db:create-admin` (`--name`, `--email`, `--role`, `--reset`); remove `ADMIN_PASSCODE` from env

## 2. Service and routes
- [x] 2.1 `AdminsService`: `me`, `list(callerId)` (sets `you`), `add(caller, dto, ip)` (verifies the owner passcode, records IP failures, generates the passcode), `remove(caller, id, ownerPasscode, ip)`
- [x] 2.2 `AdminsController` (`@Roles('owner')`) and `GET /admin/me`; `GET /admin/apps/options` in `AppsController` with `@Roles('owner','admin')`
- [x] 2.3 Apply `@Roles` to every controller per design.md; add `EMAIL_TAKEN`, `CANNOT_REMOVE_SELF`, `ADMIN_NOT_FOUND`
- [x] 2.4 Demo seed: owner `admin@example.com` and admin `mai.do@example.com`, with fixed demo passcodes

## 3. Tests and docs
- [x] 3.1 Unit: `test/admins/admins.spec.ts` (add, duplicate, wrong owner passcode, remove self, remove other ends sessions)
- [x] 3.2 Integration: `api.e2e.spec.ts` (add, duplicate, role 403/200, remove) and `create-admin.e2e.spec.ts` (first owner, duplicate, `--reset`); unit role matrix in `test/admins/admins.spec.ts`
- [x] 3.3 Docs: `README.md` (first owner, recovery), `docs/architecture.md` (roles)
- [x] 3.4 `pnpm build && pnpm lint && pnpm test`
