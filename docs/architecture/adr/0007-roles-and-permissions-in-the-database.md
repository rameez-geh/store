# ADR 0007: Roles and Permissions Live in the Database

## Status

Accepted, 2026-12-08. Replaces the fixed role list and the hard-coded "who manages whom" table.

## Context

Roles were a Prisma enum and the managing scope was a table in code. The owner needs the
SUPERADMIN to create roles, rank them, and decide per role what it may do, including which
activity-log categories it may read, without a release.

## Decision

- `Role` is a table: `name`, optional `nameAr`, a unique `rank`, `isSystem`, `isActive`, and a
  `key` for the five built-in roles. A lower rank is more powerful. SUPERADMIN is the only system
  role, has the fixed id `00000000-0000-4000-8000-000000000001`, and rank 0.
- Permissions are a fixed list in code (`modules/auth/permissions.ts`). The matrix is the
  `RolePermission` table. A new feature adds its permissions to the list and to the defaults; it
  never needs a schema change. The system role always holds every permission, computed in code.
- `roles.manage` (create and edit roles, edit the matrix) is locked: only SUPERADMIN has it.
- Guards check permissions, not role names. The access token is still re-checked against the
  database on every request (ADR 0005), so a matrix change applies on the user's next request.
- Managing users needs the permission and a target whose rank is strictly greater (less powerful)
  than the actor's. This also covers assigning a role. Nobody can act on their own rank or above.
- The SUPERADMIN is invisible to every other role: absent from user lists, answered with 404 on
  direct access, and absent from activity entries.
- Activity entries belong to a category (security, users, system). A role sees a category only with
  the matching `activity.read.*` permission, and only entries done by someone of its own rank or
  less powerful. Entries with no actor use the target's rank. Entries with neither (failed sign-in
  with an unknown email) and SUPERADMIN entries are visible to the SUPERADMIN only.
- Roles are never hard-deleted. A role can be deactivated only while no active user holds it.
- Database guards: one SUPERADMIN user (partial unique index on the system role id), the
  SUPERADMIN user cannot be demoted, deactivated, or deleted, and the system role cannot be
  changed or deleted.

## Consequences

- The SUPERADMIN now manages every user below rank 0, not only ADMINs. This follows from the
  rank rule the owner confirmed. Say so if the old limit should come back.
- "Last active ADMIN cannot be deactivated" now means the built-in role with key `ADMIN`.
- The migration converts users in place. Prisma has no down migration: rolling back means
  restoring the pre-migration backup.
- Each authenticated request loads the role and its permissions in the same query as the session.
