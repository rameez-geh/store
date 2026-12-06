# State Machines

## User status

`ACTIVE -> INACTIVE -> ACTIVE`

Deactivation revokes all sessions.

## Login restriction (not a status)

`lockedUntil` is set after five consecutive failures and expires after 15 minutes. A managing user can clear it, and a password reset clears it.

## Password state

`mustChangePassword = true` (created or reset by admin) `-> false` (user changes password).

## Session

`ACTIVE -> REVOKED` (logout, sign out everywhere, deactivation, reuse detected, admin revoke)
`ACTIVE -> EXPIRED` (30 days after sign-in, absolute)

Inventory states are defined in later phases.
