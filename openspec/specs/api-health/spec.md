# api-health Specification

## Purpose
Report whether the API and its database are up, and which version is running.

## Requirements

### Requirement: Health and version
The system SHALL serve a public `GET /api/health` that returns the running version from `package.json` and the database state.

#### Scenario: All up
- **WHEN** `GET /api/health` is called without a token and the database answers
- **THEN** the answer is 200 with `data: { status: "ok", version: "<package version>", db: "up" }`

#### Scenario: Database down
- **WHEN** the database ping fails
- **THEN** the answer is 503 `SERVICE_UNAVAILABLE` and `error` includes `version` and `db: "down"`
