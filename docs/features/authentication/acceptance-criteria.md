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
- Passwords shorter than 8 or longer than 64 characters are rejected (API DTO and web Zod schema).
- An admin reset sets `mustChangePassword`, clears any lock, and revokes the target's sessions.
- Changing your own password revokes your other sessions and keeps the current one.
- A managing user can clear a lock early.
- The last active ADMIN cannot be deactivated.

## User management

- A user action needs its permission from the matrix and a target whose role has a higher hierarchy number than the actor's. Otherwise 403.
- The SUPERADMIN is never listed for other roles, and direct access answers 404.
- The assigned role must be active and have a higher hierarchy number than the actor's.
- Default matrix: ADMIN has every user action. MANAGER can list users. STOREKEEPER and TECHNICIAN get 403 on the user list.
- Deactivation revokes all of the target's sessions. A user whose role is deactivated cannot be reactivated.
- The last active ADMIN cannot be deactivated.
- A user's email can be changed by the managing user and stays unique. `Rameez@Example.com ` and `rameez@example.com` are the same account.
- SUPERADMIN protections hold through both API and database paths (one SUPERADMIN, no demotion, deactivation, or deletion).

## Roles and permissions

- Only the SUPERADMIN can create and edit roles, change hierarchy numbers, deactivate roles, and edit the matrix. Everyone else gets 403.
- Hierarchy numbers are unique and between 1 and 1000 for custom roles. Names are unique ignoring case. Duplicates return 409.
- The optional Arabic name is empty until set. Clearing it restores the English fallback.
- A role cannot be deactivated while an active user has it (409). Roles are never deleted.
- The SUPERADMIN role cannot be edited, deactivated, or given a matrix.
- Unknown permissions and `roles.manage` cannot be granted (400).
- A matrix change applies on the user's next request, without signing in again.
- Role, permission, and matrix changes are recorded in the activity log.

## Activity log

- Needs at least one activity read permission. Each category (security, users, system) has its own.
- A viewer sees only entries done by their own hierarchy number or a higher (less powerful) one. An entry without an actor is judged by the user it concerns.
- Entries involving the SUPERADMIN, and failed sign-ins with an unknown email, are visible to the SUPERADMIN only.
- The list can be filtered by category. Authentication events and user mutations create records without secrets.
