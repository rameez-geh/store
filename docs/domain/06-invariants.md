# Invariants

Enforce these in the database where possible, not only in services.

- At most one SUPERADMIN row (partial unique index).
- Sign-in names are unique case-insensitively (unique index on the lowercased value or `citext`).
- Password and refresh-token values are never stored in plaintext.
- A refresh token belongs to one user and one session.
- A session's absolute expiry is fixed at creation.
- Authentication and user mutation actions create audit records in the same transaction.
- Audit records are append-only.
