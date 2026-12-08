## 1. Sign-in

- [x] 1.1 Strip whitespace, match against active unexpired token, check user-app assignment
- [x] 1.2 Refuse disabled apps (403) and blocked IPs (429) before checking the passcode
- [x] 1.3 Record failures per IP, report attempts left, reset on success
- [x] 1.4 Redirect result: the app's redirect URI, a "Taking you back" message and a profile limited by the app's scopes

## 2. Tests

- [x] 2.1 One test per scenario in `specs/auth/spec.md`
