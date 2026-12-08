# Authentication API Contract

All paths are under `/api`. Authenticated endpoints need `Authorization: Bearer <accessToken>`. The refresh token travels only in the `store_refresh_token` cookie (HttpOnly, SameSite=Strict, path `/api/auth`, Secure in production).

`User` responses never include the password hash or failure count:
`{ id, email, name, role, isActive, mustChangePassword, lockedUntil, createdAt, updatedAt }`.

## Auth

| Endpoint                     | Body                               | Success                                     |
| ---------------------------- | ---------------------------------- | ------------------------------------------- |
| `POST /auth/login` (public)  | `{ email, password }`              | 200 `{ accessToken, user }`, sets cookie    |
| `POST /auth/refresh`(public) | none (cookie)                      | 200 `{ accessToken, user }`, rotates cookie |
| `POST /auth/logout` (public) | none (cookie)                      | 204, clears cookie; idempotent              |
| `POST /auth/logout-all`      | none                               | 204, ends every session of the caller       |
| `GET /auth/me` \*            | none                               | 200 `User`                                  |
| `POST /auth/change-password` | `{ currentPassword, newPassword }` | 204, ends the caller's other sessions       |

\* `me`, `change-password`, and `logout` stay reachable while `mustChangePassword` is set. Every other authenticated route answers 403 `Password change required`.

Sign-in and refresh are rate limited per IP (`AUTH_RATE_LIMIT_PER_MINUTE`, 429 when exceeded).

## Users

| Endpoint                          | Who                        | Body                              | Success      |
| --------------------------------- | -------------------------- | --------------------------------- | ------------ |
| `GET /users`                      | SUPERADMIN, ADMIN, MANAGER | none                              | 200 `User[]` |
| `POST /users`                     | managing role              | `{ email, name, role, password }` | 201 `User`   |
| `PATCH /users/:id`                | managing role              | `{ email?, name?, role? }`        | 200 `User`   |
| `PATCH /users/:id/deactivate`     | managing role              | none                              | 200 `User`   |
| `PATCH /users/:id/reactivate`     | managing role              | none                              | 200 `User`   |
| `POST /users/:id/unlock`          | managing role              | none                              | 200 `User`   |
| `POST /users/:id/reset-password`  | managing role              | `{ password }`                    | 204          |
| `POST /users/:id/revoke-sessions` | managing role              | none                              | 204          |

Managing role: SUPERADMIN manages ADMIN; ADMIN manages STOREKEEPER, MANAGER, TECHNICIAN. The rule applies to both the target's current role and any new role.

## Audit

`GET /audit-logs?limit=50&offset=0` (any signed-in user; `limit` 1 to 200) returns `{ items, total }`, newest first.

## Errors

| Status | When                                                                    |
| ------ | ----------------------------------------------------------------------- |
| 400    | Invalid body or id; wrong current password; new password equals current |
| 401    | No or invalid token; any sign-in failure (one generic message for all)  |
| 403    | Password change required; role or managing-scope not allowed            |
| 404    | Unknown user id                                                         |
| 409    | Email already in use; deactivating the last active ADMIN                |
| 429    | Sign-in or refresh rate limit                                           |
