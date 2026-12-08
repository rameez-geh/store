# Business Rules

All authentication rules below were confirmed by the owner on 2026-12-06.

## Roles and user management

- Exactly one SUPERADMIN exists. It is created only by seed/bootstrap, never through the API.
- The SUPERADMIN cannot be deleted, deactivated, demoted, or created through the API.
- The SUPERADMIN creates and manages ADMIN accounts only (create, edit, deactivate, reactivate, reset password, sign out everywhere).
- ADMINs create and manage STOREKEEPER, MANAGER, and TECHNICIAN accounts. ADMINs cannot manage ADMIN or SUPERADMIN accounts.
- MANAGERs can view the user list (read-only).
- STOREKEEPERs and TECHNICIANs cannot view the user list.
- No user can deactivate or demote themselves.
- The last active ADMIN cannot be deactivated.
- The regulation team has no dedicated role for now; the permission matrix (Phase 8) can add one.

## Sign-in identity

- Users sign in with their email address.
- Emails are trimmed and lowercased before they are stored or compared, and they are unique.
- The managing user can change a user's email later.
- The email is only an identifier: the system sends no email and does not verify the address.

## Passwords

- The managing user sets the initial password. The account is flagged `mustChangePassword`.
- A user with `mustChangePassword` can only change their password and sign out until they set a new one.
- Password length is 8 to 64 characters.
- No self-service "forgot password". Only the managing user can reset a password (SUPERADMIN resets ADMINs; ADMINs reset other roles). A reset sets `mustChangePassword` again.
- The SUPERADMIN password is reset only through a server-side bootstrap command.
- An admin password reset revokes all of the target's sessions.
- A user changing their own password revokes their other sessions and keeps the current one.

## Sign-in and lockout

- Five consecutive failed sign-ins lock the account for 15 minutes. The lock is per account, not per IP.
- A successful sign-in resets the failure counter.
- A managing user can clear a lock early. A password reset also clears it.
- Credential failures return the same generic 401 whether the account is missing, wrong, inactive, or locked.

## Sessions and tokens

- A refresh session (family) has an absolute lifetime of 30 days from sign-in. Rotation never extends it.
- Refresh tokens rotate on every use. Reusing a superseded token revokes the whole session.
- Users can sign out of the current session or sign out everywhere (all sessions).
- Deactivating a user revokes all of their refresh sessions.
- Access tokens stop working immediately when their session is revoked or the user is deactivated. Role changes apply immediately. See ADR 0005.

## Audit

- Authentication events and user-management mutations create audit records.
- Every authenticated user can read the audit log for now. A configurable permission matrix will control this later.
- Audit records never contain passwords, hashes, tokens, or credential request bodies.

## Inventory (for later phases, decided 2026-12-06)

- The company holds radioactive sources (industrial radiography). A regulation team oversees them. Sources need their own module with stricter controls.
- Equipment that requires calibration cannot be issued unless its calibration is valid on the issue date.
- Consumables are tracked by batch and expiry date.
