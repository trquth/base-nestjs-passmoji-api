# Spec Delta

## Purpose
Fix the threshold for flagging a token close to expiry.

## MODIFIED Requirements

### Requirement: List, search and filter users
The system SHALL list users with optional `q` (case-insensitive match on name or email) and `filter` of `all`, `active`, `revoked` or `none` (none includes expired). The response SHALL include per-filter counts.

#### Scenario: Search with no results
- **WHEN** `q` matches no user
- **THEN** an empty list is returned

#### Scenario: Token state
- **WHEN** users are listed
- **THEN** each has `state` of `active`, `none`, `revoked` or `expired`, and active ones include time to expiry and a `soon` flag
- **AND** `soon` is true exactly when an active token has 10 minutes or less left
