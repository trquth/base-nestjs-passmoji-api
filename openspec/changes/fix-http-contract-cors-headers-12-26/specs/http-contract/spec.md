# Spec Delta

## Purpose
Let browser clients on another origin read the wait time of a 429.

## MODIFIED Requirements

### Requirement: CORS
The system SHALL allow cross-origin requests only from the origins listed in `CORS_ORIGINS`, and SHALL expose the `Retry-After` header to them.

#### Scenario: Listed origin
- **WHEN** a preflight comes from an origin in `CORS_ORIGINS`
- **THEN** the answer allows that origin, the `Authorization` header and the methods GET, POST, PUT, PATCH, DELETE
- **AND** responses to that origin carry `Access-Control-Expose-Headers` including `Retry-After`

#### Scenario: Other origin
- **WHEN** a request comes from an origin not in the list
- **THEN** no `Access-Control-Allow-Origin` header is sent
