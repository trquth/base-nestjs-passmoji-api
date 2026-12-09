# Spec Delta

## Purpose
Settle the Token format item: tokens have a single format, so there is nothing to set.

## MODIFIED Requirements

### Requirement: Token settings
The system SHALL store the token lifetime, one of 15 minutes, 1 hour or 24 hours (default 1 hour). A change SHALL apply only to tokens generated afterwards. Tokens SHALL always be 20 different emojis; there is no token format setting.

#### Scenario: Save
- **WHEN** `PUT /api/admin/settings/tokens` has `lifetime` of `15m`, `1h` or `24h`
- **THEN** it is stored, "Token settings saved." is returned, and existing tokens keep their expiry

#### Scenario: Invalid lifetime
- **WHEN** any other value is sent
- **THEN** 422
