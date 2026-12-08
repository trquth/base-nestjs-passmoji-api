# ip-blocking Specification

## Purpose
Track failed sign-ins per IP and block abusive IPs automatically or by hand.

## Requirements

### Requirement: Track failed attempts
The system SHALL count wrong passcodes per IP within a rolling window and record last attempt time and apps targeted.

#### Scenario: Watching
- **WHEN** an IP has failures below the limit
- **THEN** its state is `watch` and the list shows "Watching · n of <limit>"

### Requirement: Auto-block
The system SHALL block an IP after `attempts` failures within `window` minutes, for `block` minutes (defaults 5, 15, 15). With `escalate` on, each repeat block SHALL double the duration.

#### Scenario: Temporary block
- **WHEN** an IP reaches the limit
- **THEN** its state is `temp` until the block expires

#### Scenario: Repeat block
- **WHEN** the same IP is blocked again and escalate is on
- **THEN** the duration doubles

### Requirement: List IPs
The system SHALL list IPs with filter `all`, `blocked` (temp and perm), `watch`, `trusted`, with counts.

#### Scenario: No failed sign-ins
- **WHEN** no IP is recorded
- **THEN** an empty list is returned

### Requirement: Trust an IP
The system SHALL accept a valid IPv4 or IPv6 address and an optional note, and mark it trusted with failures reset.

#### Scenario: Trust
- **WHEN** `POST /api/admin/security/ips/trust` has a valid IP
- **THEN** the state is `trusted`

#### Scenario: Invalid IP
- **WHEN** the address is not IPv4/IPv6
- **THEN** 422 "Enter a valid IPv4 or IPv6 address."

#### Scenario: Already trusted
- **WHEN** the IP is already trusted
- **THEN** 422 "This IP is already trusted."

### Requirement: Remove trust
The system SHALL remove trust so the IP is treated normally.

#### Scenario: Remove
- **WHEN** `DELETE /api/admin/security/ips/:ip/trust` is called
- **THEN** the IP is no longer trusted

### Requirement: Block permanently
The system SHALL let an admin block an IP permanently.

#### Scenario: Permanent block
- **WHEN** `POST /api/admin/security/ips/:ip/block` is called
- **THEN** the state is `perm` and the IP cannot sign in until unblocked

### Requirement: Unblock
The system SHALL unblock an IP and reset its failed attempts.

#### Scenario: Unblock
- **WHEN** `DELETE /api/admin/security/ips/:ip/block` is called
- **THEN** the IP is removed from the blocked list and the message is "<ip> unblocked. Its failed attempts were reset."
