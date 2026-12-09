# Roadmap

Owner: Muhammed Rameez. Lead engineer: syamx AI. Updated 2026-12-06.

Each phase ends deployable, with green CI and updated docs. Phases are ordered by risk and dependency, not by date. One developer, so phases stay small.

## Phase 0: Foundation hardening (done 2026-12-06)

Goal: a trustworthy base before any feature code.

- [x] `git init` and first commit. LF line endings enforced (`.gitattributes`).
- [x] Pushed to GitHub (`rameez-geh/store`). First CI run green, including the Docker image build.
- [x] `commit-msg` Husky hook, so commitlint runs locally and in CI on PRs.
- [x] Runtime baseline pinned: Node.js 24, PostgreSQL 18, NestJS 12, Prisma 7.10.1 (exact).
- [x] Fix env validation (the Joi schema was silently skipped).
- [x] `docker-compose.test.yml` runs the test suite from a dedicated `test` image stage against a throwaway Postgres.
- [x] CI: Postgres service, format check, commitlint, migrations applied to a fresh DB, Docker image build.
- [x] API Dockerfile: non-root user, production dependencies only, `HEALTHCHECK`, separate `migrate` stage.
- [x] Redis, MinIO, and the web stub removed from Compose.
- [x] API basics: `enableShutdownHooks`, `cookie-parser`, `trust proxy` (`TRUST_PROXY_HOPS`), global `/api` prefix, JSON logs in production.
- [x] Bound and validate the incoming `x-request-id` header.
- [x] Verified `docker compose up --build` and the test Compose file locally. CI now smoke-tests the running stack.
- [x] API converted to native ESM with Vitest (ADR 0006).

## Phase 1: Authentication and users, API (Release 0.1, done 2026-12-08)

Rules: `docs/domain/02-business-rules.md`. Unblocked: all auth questions resolved on 2026-12-06.

- [x] Prisma schema and first migration: User, Session, RefreshToken, AuditLog. DB constraints: single SUPERADMIN, unique normalized email, SUPERADMIN protection trigger, append-only audit.
- [x] SUPERADMIN bootstrap and password reset through a server-side CLI (`src/cli/superadmin.ts`, see runbook).
- [x] Argon2id hashing. Login, refresh rotation with reuse detection, logout, logout-all, `/auth/me`, change password.
- [x] Auth guard per ADR 0005. A role guard. A `mustChangePassword` gate.
- [x] User management with managing-role scope. Lockout, unlock, reset, revoke sessions.
- [x] Per-IP rate limiting on sign-in and refresh (`@nestjs/throttler`), in addition to per-account lockout.
- [x] Audit log writes (in the same transaction) and a list endpoint.
- [x] Unit tests plus integration tests against real PostgreSQL, covering every failure and reuse path (85 tests).

## Phase 2: Web app shell (Release 0.2, done 2026-12-08)

- [x] Vite + React + Router + TanStack Query + RHF/Zod. Tailwind v4 and shadcn/ui (Base UI).
- [x] Zod schemas (email, password 8 to 64) live in `apps/web/src/lib/schemas.ts`. `packages/shared` stays empty until a second app needs shared code.
- [x] Sign in, forced password change, protected and role-aware routes, in-memory access token with silent refresh (one refresh at a time across tabs).
- [x] Users admin screens and the Activity log (audit log).
- [x] English and Arabic (RTL), light and dark mode, Riyadh time.
- [x] nginx web container serving the app and proxying `/api` on one origin.
- [x] One Playwright flow, run in CI against the Compose stack.

## Release 0.2.1: Roles and permission matrix (done 2026-12-08)

- [x] Roles as data with unique hierarchy numbers and an optional Arabic name. ADR 0007.
- [x] Permission matrix edited by the SUPERADMIN only. Guards check permissions, not role names.
- [x] SUPERADMIN hidden from every other role. Managing needs the permission and a higher hierarchy number.
- [x] Activity log categories (security, users, system) and hierarchy-based visibility.
- [x] Roles and Permissions screens. Existing users migrated in place.

## Phase 3: On-prem pilot readiness (Release 0.3)

Ship auth to the company server before inventory, to prove the deploy path.

- Reverse proxy with TLS, Secure/SameSite cookies, production env checklist.
- `prisma migrate deploy` in the release procedure. Documented rollback.
- Nightly `pg_dump` backups and a restore test that has actually been run.
- Health monitoring and log retention. Runbook updated.

## Phase 4: Catalog and locations

- Item catalog: serialized equipment types vs consumables. Flags for "requires calibration" and "radioactive source".
- Stores and storage locations.
- CSV import with a dry-run validation report, and CSV export.

## Phase 5: Consumables ledger with batch and expiry

- Append-only stock movement ledger (receive, issue, return, consume, adjust) with reason codes.
- Batch and expiry on every consumable movement. DB constraint: balances never negative.
- Expired batches cannot be issued (open question 5: hard block or override). FEFO suggestion.
- Current stock by store, item, and batch. Expiring-soon list.

## Phase 6: Serialized equipment, custody, calibration gate

- Equipment registry: serial, status, location, current custodian.
- Issue and return with condition, job or reason link, technician acknowledgement.
- Calibration records (certificate number, date, due date, optional file, which brings in object storage). Issue is blocked unless calibration is valid on the issue date.
- Custody view per technician. Damage and loss flows. History is never deleted.

## Phase 7: Radioactive sources (with the regulation team)

Starts with a discovery session with the regulation team / RSO. Blocked by open questions 1 and 2.

- Source registry: isotope, serial, activity at reference date with computed current activity (decay), container/exposure device, leak-test due dates.
- Custody with stricter rules: authorized and certified holders only, daily/site location log, return deadlines.
- Separate audit trail views and regulatory reports in the regulator's required format.
- Stricter invariants. Every source movement is double-recorded (issuer and receiver).

## Phase 8: Visibility and control

- Dashboards: stock, custody, overdue returns, calibration and expiry due.
- Permission matrix: done in Release 0.2.1 (see ADR 0007). Later phases add their permissions to the list in `permissions.ts`.
- Notifications for calibration due, batch expiry, leak test due, and overdue returns.

## Later, only after validated need

Barcode/QR scanning, mobile or offline field use, procurement, finance integration, inspection-reporting integration.
