# Business Rules

All authentication rules below were confirmed by the owner on 2026-12-06.

## Roles, permissions, and user management

Decided by the owner on 2026-12-08 (ADR 0007). Replaces the fixed role list.

- Exactly one SUPERADMIN exists. It is created only by the server bootstrap command, never through the API.
- The SUPERADMIN cannot be deleted, deactivated, demoted, or created through the API. It is the only system role and cannot be edited.
- The SUPERADMIN is invisible to every other role: not in user lists, not found by id, not in the activity log.
- Roles are data. Only the SUPERADMIN creates and edits roles and the permission matrix. Built-in roles: Admin, Manager, Storekeeper, Technician.
- Every role has a **hierarchy number**: unique, a lower number is more powerful. The SUPERADMIN is 0, custom roles are 1 to 1000. Built-in numbers: Admin 10, Manager 20, Storekeeper 30, Technician 40.
- Each role has a name, plus an optional Arabic name for the web app (empty until someone sets it; the English name is shown meanwhile). Role names are unique ignoring case.
- A role is never deleted. It can be deactivated only while no active user has it. A user whose role is deactivated cannot be reactivated.
- Permissions come from a fixed list in code and are granted to roles in the matrix. The SUPERADMIN always holds all of them. "Add and edit roles and permissions" can never be granted to another role.
- Managing a user (create, edit, change role, deactivate, reset password, unlock, sign out) needs the matching permission **and** a target whose hierarchy number is higher (less powerful) than your own. The same applies to the role you assign. Nobody manages their own rank or above.
- No user can deactivate or demote themselves. The last active Admin cannot be deactivated.
- Default matrix: Admin has all user actions, can see roles, and reads all activity. Manager reads users and roles. Storekeeper and Technician read activity only. The SUPERADMIN has everything.
- The regulation team has no dedicated role for now. The SUPERADMIN can add one.
- Master data (items, units, locations and so on) is managed by Admin through permissions added with each module. Roles and the matrix are SUPERADMIN-only.

## Sign-in identity

- Users sign in with their email address.
- Emails are trimmed and lowercased before they are stored or compared, and they are unique.
- The managing user can change a user's email later.
- The email is only an identifier: the system sends no email and does not verify the address.

## Passwords

- The managing user sets the initial password. The account is flagged `mustChangePassword`.
- A user with `mustChangePassword` can only change their password and sign out until they set a new one.
- Password length is 8 to 64 characters.
- No self-service "forgot password". Only the managing user can reset a password (anyone with the reset permission, for a lower-ranked user). A reset sets `mustChangePassword` again.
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
- Access tokens stop working immediately when their session is revoked or the user is deactivated. Role and permission changes apply on the next request. See ADR 0005 and ADR 0007.

## Audit

- Authentication events and user-management mutations create audit records.
- Activity entries belong to a category: **security** (sign-ins, lockouts, password changes), **users** (user, role, and permission changes), or **system** (server commands, and later backups and scheduled jobs).
- A role sees a category only if it holds that category's read permission, and only entries done by someone of its own hierarchy number or a higher number (less powerful). An entry without an actor is judged by the user it concerns.
- Entries involving the SUPERADMIN, and failed sign-ins with an unknown email, are visible to the SUPERADMIN only.
- By default every role reads the security and user categories. Admin also reads system.
- Audit records never contain passwords, hashes, tokens, or credential request bodies.

## Inventory (for later phases, decided 2026-12-06)

- The company holds radioactive sources (industrial radiography). A regulation team oversees them. Sources need their own module with stricter controls.
- Equipment that requires calibration cannot be issued unless its calibration is valid on the issue date.
- Consumables are tracked by batch and expiry date.
