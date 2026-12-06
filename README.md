# Store

Store is an internal inventory and equipment-custody platform for an oil-and-gas inspection service provider.

This repository is in the authentication and authorization phase. Inventory, equipment, jobs, and reporting are not implemented. See `docs/product/roadmap.md`.

## Prerequisites

- Node.js 24 (`.nvmrc`)
- npm 11 or later
- Docker Desktop or Docker Engine with Compose
- PostgreSQL client tools for database inspection (optional)

Pinned platform versions: Node.js 24, PostgreSQL 18, NestJS 12, Prisma 7.10.1.

## Local setup

```bash
nvm use
npm install
cp .env.example .env
docker compose up --build
```

On Windows PowerShell, copy the environment file with `Copy-Item .env.example .env`.

Local ports:

- API: `http://localhost:3000/api`
- PostgreSQL: `localhost:5432`

The web app arrives in Phase 2.

## Environment variables

Copy `.env.example` and replace the secret placeholders. The API validates its environment at start-up and refuses to start when a value is missing or invalid. In production, JWT secrets must be at least 32 characters. Never commit `.env` or real credentials.

## Run commands

```bash
npm run dev          # API in watch mode (generates the Prisma client first)
npm run lint
npm run typecheck
npm test
npm run build
npm run format:check
```

Run just the database in Docker and the API on the host:

```bash
docker compose up -d postgres
npm run dev --workspace=@store/api
```

Health endpoints:

- `GET http://localhost:3000/api/health/live`: the process is up
- `GET http://localhost:3000/api/health/ready`: the database is reachable

## Database migrations

The Prisma schema lives in `apps/api/prisma`. Configuration is in `apps/api/prisma.config.ts`, which reads the root `.env`. The generated client is written to `apps/api/src/generated` and is not committed.

```bash
npm run db:migrate --workspace=@store/api   # create/apply a migration in development
npm run db:deploy --workspace=@store/api    # apply committed migrations
```

In Docker, the `migrate` service applies migrations once before the API starts.

Reset the local database only when its data is disposable:

```bash
docker compose down -v
docker compose up --build
```

## Docker Compose

```bash
docker compose up --build
docker compose ps
docker compose logs -f
docker compose down
docker compose down -v
```

The test Compose file runs the API test suite against a throwaway PostgreSQL database:

```bash
docker compose -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from api-test
docker compose -f docker-compose.test.yml down
```

## Notes

- API tests run Jest with `--experimental-vm-modules`, because NestJS 12 and Prisma 7 ship ES modules and the API stays CommonJS.
- Commit messages must follow Conventional Commits. A `commit-msg` hook enforces this.

## Troubleshooting

- If a port is already in use, stop the conflicting process or change the port in the Compose file.
- If PostgreSQL does not become healthy, inspect `docker compose logs postgres`.
- If PostgreSQL fails after a major version change, the old data volume is incompatible. Remove it with `docker compose down -v` (local data only).
- If Docker containers keep stale configuration, run `docker compose down -v` then `docker compose up --build`.
- Do not copy production credentials into `.env.example`.
