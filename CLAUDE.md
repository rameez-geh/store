# CLAUDE.md

## Product

Store is an internal inventory and equipment-custody platform for an oil-and-gas NDT inspection company. The company holds regulated radioactive sources, calibrated instruments, and batch/expiry consumables.

Current phase: see `docs/product/roadmap.md`. Release 0.1 covers authentication and authorization only.

## Source of truth

- Business rules: `docs/domain/02-business-rules.md` (rules marked "(proposed)" are not confirmed yet).
- Open questions: `docs/domain/07-open-questions.md`. Do not implement around an open question. Ask.
- Decisions: `docs/architecture/adr/`. Write an ADR before changing a recorded decision.
- Acceptance criteria per feature: `docs/features/<feature>/acceptance-criteria.md`.

## Stack

- NestJS and TypeScript
- PostgreSQL 18 and Prisma 7 (versions pinned; Node.js 24, NestJS 12)
- React, TypeScript, Vite, React Router, TanStack Query
- React Hook Form and Zod
- Tailwind CSS
- npm workspaces
- Docker Compose

## Structure

- `apps/api`: modular NestJS backend, native ESM (ADR 0006). Relative imports end in `.js`. Prisma schema in `apps/api/prisma`, config in `apps/api/prisma.config.ts`. The generated client lives in `apps/api/src/generated` (gitignored; import from `../generated/prisma/client.js`). All routes are under `/api`.
- `apps/web`: React frontend
- `packages/shared`: types and validation shared by apps
- `docs`: product, domain, architecture, feature, and operations documentation

## Architecture rules

- Keep one modular monolith; do not introduce microservices or CQRS.
- Controllers stay thin; services contain business logic.
- Use dependency injection.
- Validate external input with DTOs and Zod on the frontend.
- Do not expose Prisma directly to controllers.
- Backend authorization is authoritative.
- Do not add Redis, queues, or object storage until a roadmap phase needs them.

## Auth rules (summary; details in business rules)

- One SUPERADMIN, created only by the server bootstrap command. It is invisible to every other role and alone edits roles and the permission matrix (ADR 0007).
- Roles are database rows with a unique hierarchy number (lower is more powerful). Guards check permissions from the matrix, never role names. Managing a user needs the permission and a target with a higher hierarchy number. New features add their permissions to `apps/api/src/modules/auth/permissions.ts` and its defaults.
- Users sign in with their email (trimmed, lowercased, unique; the system never sends email).
- Admin-set initial password and forced change on first sign-in. Length 8 to 64. Admin reset only. A reset revokes all of the target's sessions; changing your own password revokes your other sessions.
- Per-account lockout: 5 failures, 15 minutes.
- Refresh session: absolute 30 days, rotation with reuse detection, sign out everywhere.
- Access tokens are checked against session and user state on every request (ADR 0005), so deactivation and revocation are instant.
- Activity entries have a category (security, users, system), each with its own read permission. A viewer sees only entries done by their rank or lower, and never the SUPERADMIN's.

## Web UI direction (owner, 2026-12-08)

- Company: Gulf Engineering House (GEH). The app is "GEH Store". Logo is a placeholder until the owner supplies a web-ready file.
- Plain corporate internal dashboard. Minimal, no decoration, nothing fancy. Users are not tech-savvy: every screen explains itself in plain words, buttons say exactly what they do, risky actions ask for confirmation, empty and error states say what to do next.
- Desktop and laptop first.
- Standard colours: neutral greys, one blue for primary actions, red only for destructive ones. All colours are CSS variables in `apps/web/src/index.css` so the palette can be swapped. Never hard-code colours in components.
- Highly readable standard fonts, self-hosted (works without internet): Inter for Latin, Noto Sans Arabic for Arabic.
- Light and dark mode.
- English and Arabic (RTL) in the frontend only. The API, database, and audit data stay English; the web app translates enums, roles, and errors itself. Use logical CSS properties (`ms-`, `pe-`, `start-`) so RTL works.
- Dates and times are shown in the Asia/Riyadh time zone.
- Roles come from the API. Built-in names: Super admin, Admin, Manager, Storekeeper, Technician; custom roles may have an optional Arabic name, shown in Arabic mode (English until set). The audit log is called "Activity log" in the UI. Show or hide screens and actions by permission (can(user, ...)), never by role name.
- Built with shadcn/ui components and semantic tokens; follow the shadcn skill rules.

## Domain safety

- Radioactive-source, custody, calibration, and stock-ledger records are append-only. Never hard-delete history.
- Gates (valid calibration before issue, no expired batch issue, non-negative stock, one active custody) are enforced in services and with DB constraints where possible.
- Radioactive-source rules come from the regulation team. Never guess them.

## Feature workflow

1. Confirm the scope and acceptance criteria.
2. Inspect current callers and affected tests/configuration.
3. Implement the smallest complete change.
4. Add focused tests.
5. Run lint, typecheck, tests, and builds.
6. Update feature and API documentation, and tick the roadmap.

Ask before inventing business rules outside the written requirements.

## Testing

- Test auth and authorization behavior through unit and integration tests.
- Use a real PostgreSQL test database for API integration tests.
- Do not skip failure and reuse cases for refresh tokens.
- Test every role against every user-management endpoint (allowed and forbidden).
- Keep the Playwright suite limited to critical flows.
- API tests use Vitest. Import `describe`, `it`, `expect`, and `vi` from `vitest` (no globals).

## Git and release

- Use Conventional Commits.
- CI validates pull requests and `main`; it does not deploy.
- Keep changes small and reviewable.

## Database

- Use Prisma versioned migrations. They run as a one-off job (`migrate` image stage), never at API start-up.
- Dependency versions for Node, PostgreSQL, NestJS, and Prisma are pinned. Upgrades are deliberate, one per commit. Prisma install scripts are allowed per exact version in root `allowScripts`.
- Protect correctness with database constraints.
- Never store plaintext passwords or refresh tokens.
- Seed credentials only through environment variables outside production.

## Security

- Never log secrets, passwords, password hashes, tokens, or credential request bodies.
- Store access tokens only in memory and refresh tokens only in the HttpOnly cookie.
- Use Argon2id or bcrypt.
- Never weaken role or SUPERADMIN protections.

## Environment

- Dev machine is Windows with PowerShell. Write PowerShell commands, or use npm scripts. PowerShell reports native stderr as exit code 1; check the real output before assuming a failure.
- Config is validated in `apps/api/src/config/env.validation.ts`. Add every new env var there and to `.env.example`.

## Agent working notes

- Use cheap, fast work (sub-agents, narrow reads) for lookups and doc edits. Save deep reasoning for auth, authorization, migrations, and inventory invariants.
- Review security-sensitive diffs (auth, guards, migrations) before calling them done.

## Commands

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run format:check
npm run db:migrate --workspace=@store/api
npm run db:deploy --workspace=@store/api
docker compose up --build
docker compose down
docker compose -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from api-test
npm run e2e --workspace=@store/web   # fresh Compose stack only (docker compose down -v first)
```
