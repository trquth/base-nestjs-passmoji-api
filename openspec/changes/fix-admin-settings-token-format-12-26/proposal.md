# Proposal

## Why
The `admin-settings` spec says the design "also shows a 'Token format' item whose options are TBD". Passmoji has one token format: 20 different emojis from a fixed set. The admin app should not show a setting that changes nothing, and the spec should not keep an open TBD.

## What Changes
- "Token format" is dropped from the settings. Tokens are always 20 emojis. There is no route or column for it.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `admin-settings`: removes the Token format TBD.

## Impact
- Code: none.
- Depends on: `fix-admin-settings-own-account-12-26` (same capability; archive this one after it).
- Admin client: `feat-admin-settings-12-26` removes the "Token format" row.
- Design views: Settings 1 (Tokens section). The design still shows the row; tell the designer.
