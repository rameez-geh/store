# Store

Store is an internal inventory and equipment-custody platform for an oil-and-gas inspection service provider.

This repository is in the authentication and authorization phase. Inventory, equipment, jobs, and reporting are not implemented.

## Prerequisites

- Node.js 22 (`.nvmrc`)
- npm 10 or later
- Docker Desktop or Docker Engine with Compose
- PostgreSQL client tools for database inspection (optional)

## Local setup

```bash
nvm use
npm install
cp .env.example .env
docker compose up --build
```

On Windows PowerShell, copy the environment file with `Copy-Item .env.example .env`.

Local ports:

- API: `http://localhost:3000`
- Web: `http://localhost:5173`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`
- MinIO: `http://localhost:9001`

## Environment variables

Copy `.env.example` and replace secret placeholders before running authenticated features. Required API variables are validated at startup in Step 2 and later. Never commit `.env` or real credentials.

## Run commands

Start the API foundation locally:

```bash
npm run dev --workspace=@store/api
```

With Docker Desktop running, start the local infrastructure and API:

```bash
docker compose up --build -d postgres redis api
```

Health endpoints:

- `GET http://localhost:3000/health/live`
- `GET http://localhost:3000/health/ready`

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

The API uses `GET /health/live` for liveness and `GET /health/ready` for database readiness.

## Database migrations

After the Prisma schema is implemented:

```bash
npx prisma migrate dev
npx prisma migrate deploy
npx prisma db seed
npx prisma studio
```

Reset the local database only when its data is disposable:

```bash
npx prisma migrate reset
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

The test Compose file uses separate services and ports:

```bash
docker compose -f docker-compose.test.yml up --build
docker compose -f docker-compose.test.yml down -v
```

## Troubleshooting

- If a port is already in use, stop the conflicting process or change the port in the Compose file.
- If PostgreSQL does not become healthy, inspect `docker compose logs postgres`.
- If Redis does not become healthy, inspect `docker compose logs redis`.
- If Docker containers retain stale configuration, run `docker compose down -v` then `docker compose up --build`.
- Do not copy production credentials into `.env.example`.
