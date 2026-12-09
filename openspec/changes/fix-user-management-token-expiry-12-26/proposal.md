# Proposal

## Why
Users 1 shows a clock icon next to "in 8 min" and none next to "in 42 min". The `user-management` spec leaves the threshold TBD. The code already uses 10 minutes (`SOON_MS`), but no spec or test fixes that limit.

## What Changes
- `soon` is true when an active token has 10 minutes or less left. The TBD is removed.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `user-management`: the `soon` threshold is 10 minutes.

## Impact
- Code: none (`SOON_MS` in `src/services/users.service.ts` is already 10 minutes); remove its "TBD" comment.
- Tests: a boundary test.
- Admin client: `feat-user-tokens-12-26` shows the icon from the API's `soon` flag.
- Design views: Users 1.
