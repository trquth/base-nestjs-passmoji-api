# http-contract Specification

## Purpose
One HTTP contract for every Passmoji client: a success envelope, a failure envelope with stable codes, a global auth guard, Swagger and CORS.

## Requirements

### Requirement: Success envelope
The system SHALL wrap every successful response body as `{ success: true, data, message, meta?, timestamp }`, where `message` defaults to `"OK"` and `timestamp` is ISO-8601. A 204 response SHALL have no body.

#### Scenario: Object response
- **WHEN** an admin calls `GET /api/admin/settings`
- **THEN** the answer is 200 with `success: true` and the settings under `data`

#### Scenario: Empty response
- **WHEN** an admin calls `DELETE /api/admin/apps/:id` for an existing app
- **THEN** the answer is 204 with no body

### Requirement: Failure envelope
The system SHALL answer every failure as `{ success: false, error: { code, message, details?, ...extra }, timestamp }`, where `code` is a stable `ErrorCode`. A 5xx response SHALL show "Something went wrong." and never leak internals.

#### Scenario: Validation details
- **WHEN** `POST /api/admin/users` has an empty name and an invalid email
- **THEN** the answer is 422 `VALIDATION_ERROR`
- **AND** `error.details` lists `{ field: "name" }` and `{ field: "email" }` with their messages

#### Scenario: Too many attempts
- **WHEN** a blocked IP calls `POST /api/auth/signin`
- **THEN** the answer is 429 `TOO_MANY_ATTEMPTS` with `error.retryAfterSeconds`, plus a matching `Retry-After` header

#### Scenario: Unknown route
- **WHEN** a client calls `GET /api/nope`
- **THEN** the answer is 404 `NOT_FOUND`

### Requirement: Global admin guard
The system SHALL require a valid admin session token on every route except those marked public (`POST /api/auth/signin`, `POST /api/auth/admin/signin`, `GET /api/health`). Routes marked with roles SHALL refuse other roles.

#### Scenario: No token
- **WHEN** `GET /api/admin/apps` is called without `Authorization`
- **THEN** the answer is 401 `UNAUTHORIZED` "Sign in as an admin to continue."

#### Scenario: Wrong role
- **WHEN** an admin whose role is not allowed on a route calls it
- **THEN** the answer is 403 `ADMIN_ROLE_REQUIRED`

#### Scenario: Idle session
- **WHEN** a session has been idle longer than its admin's inactivity setting
- **THEN** the session is deleted and the answer is 401 `UNAUTHORIZED`

### Requirement: API documentation
The system SHALL serve OpenAPI docs at `/api/docs` and `/api/docs-json`. In production they SHALL be served only when `SWAGGER_ENABLED=true`, and then only with Basic auth.

#### Scenario: Production default
- **WHEN** `NODE_ENV=production` and `SWAGGER_ENABLED` is unset
- **THEN** `GET /api/docs` answers 404

#### Scenario: Production with wrong credentials
- **WHEN** Swagger is enabled in production and the Basic credentials are wrong
- **THEN** the answer is 401

### Requirement: CORS
The system SHALL allow cross-origin requests only from the origins listed in `CORS_ORIGINS`.

#### Scenario: Listed origin
- **WHEN** a preflight comes from an origin in `CORS_ORIGINS`
- **THEN** the answer allows that origin, the `Authorization` header and the methods GET, POST, PUT, PATCH, DELETE

#### Scenario: Other origin
- **WHEN** a request comes from an origin not in the list
- **THEN** no `Access-Control-Allow-Origin` header is sent
