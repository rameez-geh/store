# Authentication Test Plan

## Unit tests

- Password hashing and verification
- Token signing, hashing, and rotation
- Refresh reuse detection
- Permission guards, the rank rule, and activity visibility
- Account lockout
- SUPERADMIN and final-admin protections

## Integration tests

- Login, refresh, logout, and `/auth/me`
- Active, inactive, and locked accounts
- Reused refresh families
- Admin and non-admin user management
- Audit event creation

## Frontend tests

- Login validation and protected routes
- Generic credential errors
- Role-aware navigation
- User list and forms
- SUPERADMIN action protection

## End-to-end tests

One critical flow: admin creates a storekeeper, both sign out and in, and the storekeeper cannot access users.
