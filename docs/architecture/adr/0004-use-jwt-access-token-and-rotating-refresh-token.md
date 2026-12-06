# ADR 0004: Use JWT Access and Rotating Refresh Tokens

## Decision

Use a short-lived JWT access token and a rotating refresh token stored only as a hash in PostgreSQL. Send refresh tokens in an HttpOnly cookie.

## Reason

This avoids browser storage for long-lived credentials while keeping refresh sessions revocable and replacing superseded tokens securely.
