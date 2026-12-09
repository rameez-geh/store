# Glossary

- **User:** An authenticated person with a role and account status.
- **Email (sign-in identity):** The unique, changeable address a user signs in with. Used only as an identifier; no email is sent.
- **SUPERADMIN:** The single protected system owner. Creates roles and edits the permission matrix. Invisible to all other roles.
- **Hierarchy number:** A role's unique rank. Lower is more powerful. You can manage only roles with a higher number than yours.
- **Permission matrix:** Which permissions each role holds. Edited by the SUPERADMIN only.
- **Managing user:** Someone with the needed permission, acting on a user whose role has a higher hierarchy number.
- **Session (refresh family):** The refresh tokens derived from one sign-in. Absolute 30-day lifetime.
- **Access token:** A short-lived signed token naming a user and session, validated against the database on every request.
- **Refresh token:** A rotating secret issued as an HttpOnly cookie, stored only as a hash.
- **Audit log:** Immutable evidence of authentication and user-management actions.
- **Radioactive source:** A sealed source (e.g. Ir-192, Se-75) used for industrial radiography. Regulated; tracked in its own module.
- **Calibration:** A dated certificate showing an instrument is within tolerance until its due date. Valid calibration is required to issue the instrument.
- **Batch:** A consumable lot with its own expiry date and quantity.
