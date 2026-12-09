# Proposal

## Why
`POST /api/admin/apps` limits `name` to 60 characters, but that rule has no message of its own. A longer name answers 422 with class-validator's default English text ("name must be shorter than or equal to 60 characters"). The admin app shows that text as it comes. Every other field on Apps 2 has written copy.

## What Changes
- A name over 60 characters answers 422 `VALIDATION_ERROR` "Use 60 characters or fewer." This copy is proposed, because the design has none; confirm it at review.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `app-registration`: the app name length has its own message.

## Impact
- Code: `src/dtos/apps.dto.ts` (`@MaxLength(60, { message })`).
- ErrorCode: none new (`VALIDATION_ERROR`).
- Admin client: `feat-client-apps-12-26` shows the API message.
- Design views: Apps 2 and 3.
