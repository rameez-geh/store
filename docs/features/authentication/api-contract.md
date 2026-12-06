# Authentication API Contract

The request and response shapes will be finalized during backend implementation.

Public endpoints:

- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

Authenticated endpoints:

- `GET /auth/me`
- `POST /auth/change-password` (allowed while `mustChangePassword` is set)
- `POST /auth/logout-all` (sign out everywhere)
- `GET /users` (SUPERADMIN, ADMIN, MANAGER)
- `POST /users`
- `PATCH /users/:id`
- `PATCH /users/:id/deactivate`
- `PATCH /users/:id/reactivate`
- `POST /users/:id/reset-password`
- `POST /users/:id/unlock`
- `POST /users/:id/revoke-sessions`
- `GET /audit-logs` (all authenticated users for now)

The managing-role scope is enforced on every `/users/:id` mutation (see business rules).

Error responses use consistent HTTP status codes and generic credential failures.
