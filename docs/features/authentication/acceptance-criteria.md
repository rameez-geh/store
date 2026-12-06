# Authentication Acceptance Criteria

Rules: `docs/domain/02-business-rules.md`.

## Sign-in and sessions

- Valid credentials return an access token and set an HttpOnly refresh cookie.
- Invalid, inactive, and locked accounts get the same generic 401.
- Five consecutive failures lock that account for 15 minutes. Other accounts from the same IP are unaffected.
- Refresh rotates the token. Reusing a superseded token revokes the session.
- A refresh after 30 days from sign-in fails, even when it has been rotated recently.
- Logout revokes the current session and clears the cookie.
- Sign out everywhere revokes all of the user's sessions.
- An access token is rejected on the next request after its session is revoked or its user is deactivated.
- `/auth/me` returns the authenticated profile, including `mustChangePassword`.

## Passwords

- A user with `mustChangePassword` gets 403 on every endpoint except change password, logout, and `/auth/me`.
- Passwords shorter than 8 or longer than 16 characters are rejected (API DTO and web Zod schema).
- An admin reset sets `mustChangePassword` and revokes the target's sessions.

## User management

- The SUPERADMIN can manage ADMINs only. Attempts on other roles return 403.
- ADMINs can manage STOREKEEPER, MANAGER, and TECHNICIAN only. Attempts on ADMIN or SUPERADMIN return 403.
- MANAGERs can list users but cannot mutate them.
- STOREKEEPERs and TECHNICIANs get 403 on the user list.
- Deactivation revokes all of the target's sessions.
- The sign-in name can be changed and stays unique (case-insensitive).
- SUPERADMIN protections hold through both API and database paths (DB constraint allows one SUPERADMIN).

## Audit

- Authentication events and user mutations create audit records without secrets.
- Every authenticated user can list audit records.
