# ADR 0005: Validate the Session on Every Authenticated Request

## Status

Accepted, 2026-12-06

## Context

Deactivation, sign out everywhere, and refresh-token reuse must cut off access immediately. A stateless JWT stays valid until it expires.

## Decision

- The access token carries `sub` (user id) and `sid` (session id). It does not carry the role.
- The auth guard verifies the signature, then loads the session and user in one primary-key query. It rejects the request if the session is revoked or past its absolute expiry, or if the user is inactive.
- Role and `mustChangePassword` come from the database row, so changes apply on the next request.
- No Redis. One indexed query per request is cheap at internal-company scale.

## Consequences

- Revocation is instant and has one source of truth (PostgreSQL).
- Every authenticated request needs the database. Readiness already depends on it.
- If load ever demands it, add a short-lived cache with explicit invalidation, and write an ADR first.
