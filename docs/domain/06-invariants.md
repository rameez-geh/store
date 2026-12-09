# Invariants

Enforce these in the database where possible, not only in services.

- At most one SUPERADMIN user (partial unique index on the fixed system role id).
- Role hierarchy numbers are unique, role names are unique ignoring case, and only the fixed system role has rank 0 or `isSystem`.
- The system role cannot be changed or deleted, in the database.
- Emails are unique. The service stores them trimmed and lowercased, and a DB check constraint (`email = lower(btrim(email))`) rejects anything else.
- Password and refresh-token values are never stored in plaintext.
- A refresh token belongs to one user and one session.
- A session's absolute expiry is fixed at creation.
- Authentication and user mutation actions create audit records in the same transaction.
- Audit records are append-only.
