# Open Questions

Owner: Muhammed Rameez. Resolved answers move into `02-business-rules.md`.

## Authentication (blocking Phase 1)

1. **Sign-in name:** is it a username (e.g. `rameez.m`) or an email address? Who can change it: only the managing user, or the user too?
2. **Password maximum of 16:** NIST SP 800-63B recommends allowing at least 64 characters, and a short maximum blocks passphrases and password managers. Recommendation: 8 to 64. Keep 16?
3. **Proposed defaults:** confirm the rules marked "(proposed)" in `02-business-rules.md`: session revocation on password reset/change, early unlock, and the last-active-ADMIN rule.
4. **Regulation team:** do its members need their own role (e.g. RSO / COMPLIANCE) in v1, or can they wait for the permission matrix?

## Inventory (blocking later phases)

5. Which radiation regulator and jurisdiction apply? This decides required source records and reports.
6. Must a technician hold a valid radiographer certification/licence before a source can be issued to them?
7. Is equipment issued to a person only, or also to a vehicle, site, or project?
8. For calibration, is a certificate number and due date enough, or must the certificate file be uploaded?
9. Can expired consumables be issued with an override, or is it a hard block? Is FEFO (first-expiry-first-out) suggested or enforced?
10. Who approves write-offs, damage, loss, and adjustments?
11. Expected volumes: users, equipment items, sources, consumable SKUs, stores, monthly transactions.
