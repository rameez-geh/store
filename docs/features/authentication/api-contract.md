# Authentication API Contract

All paths are under `/api`. Authenticated endpoints need `Authorization: Bearer <accessToken>`. The refresh token travels only in the `store_refresh_token` cookie (HttpOnly, SameSite=Strict, path `/api/auth`, Secure in production).

`Role` is `{ id, key, name, nameAr, rank, isSystem, isActive }` (a lower `rank` is more powerful). `User` responses never include the password hash or failure count:
`{ id, email, name, role: Role, isActive, mustChangePassword, lockedUntil, createdAt, updatedAt }`. Sign-in, refresh, and `/auth/me` return the user with `permissions: string[]`.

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

Each endpoint needs the permission shown, and a target whose role has a higher hierarchy number than the caller's (the same goes for `roleId`). A missing permission or a target at or above the caller's rank is 403. The SUPERADMIN does not exist for other roles (404).

| Endpoint                          | Permission              | Body                                | Success      |
| --------------------------------- | ----------------------- | ----------------------------------- | ------------ |
| `GET /users`                      | `users.read`            | none                                | 200 `User[]` |
| `POST /users`                     | `users.create`          | `{ email, name, roleId, password }` | 201 `User`   |
| `PATCH /users/:id`                | `users.update`          | `{ email?, name?, roleId? }`        | 200 `User`   |
| `PATCH /users/:id/deactivate`     | `users.deactivate`      | none                                | 200 `User`   |
| `PATCH /users/:id/reactivate`     | `users.deactivate`      | none                                | 200 `User`   |
| `POST /users/:id/unlock`          | `users.reset_password`  | none                                | 200 `User`   |
| `POST /users/:id/reset-password`  | `users.reset_password`  | `{ password }`                      | 204          |
| `POST /users/:id/revoke-sessions` | `users.revoke_sessions` | none                                | 204          |

## Roles and permissions

| Endpoint                      | Permission                                     | Body / result                                                                |
| ----------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------- |
| `GET /roles`                  | `roles.read`, `users.create` or `users.update` | `Role[]` with `activeUsers`; system role only for the SUPERADMIN             |
| `GET /roles/matrix`           | `roles.manage`                                 | `{ permissions: [{ key, group, locked }], roles: [Role & { permissions }] }` |
| `POST /roles`                 | `roles.manage`                                 | `{ name, nameAr?, rank }` (rank 1 to 1000), 201 `Role`                       |
| `PATCH /roles/:id`            | `roles.manage`                                 | `{ name?, nameAr?, rank? }` (empty `nameAr` clears it)                       |
| `PATCH /roles/:id/deactivate` | `roles.manage`                                 | 200 `Role`; 409 while active users hold it                                   |
| `PATCH /roles/:id/reactivate` | `roles.manage`                                 | 200 `Role`                                                                   |
| `PUT /roles/:id/permissions`  | `roles.manage`                                 | `{ permissions: string[] }` replaces the set, 200                            |

`roles.manage` is locked to the SUPERADMIN and cannot be granted. Permissions are listed in `apps/api/src/modules/auth/permissions.ts`. The SUPERADMIN role cannot be changed (403).

## Activity log

`GET /audit-logs?limit=50&offset=0&category=security|users|system` returns `{ items, total }`, newest first, each item with its `category`. It needs at least one `activity.read.*` permission. A caller sees only the categories they hold, and only entries done by their own hierarchy number or a higher one. See business rules.

## Errors

| Status | When                                                                               |
| ------ | ---------------------------------------------------------------------------------- |
| 400    | Invalid body or id; unknown role or permission; wrong current password             |
| 401    | No or invalid token; any sign-in failure (one generic message for all)             |
| 403    | Password change required; missing permission; target at or above the caller's rank |
| 404    | Unknown user or role id; the SUPERADMIN, for anyone else                           |
| 409    | Email in use; role name or rank in use; last active ADMIN; role still has users    |
| 429    | Sign-in or refresh rate limit                                                      |
