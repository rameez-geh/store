# Operations Runbook

## Local startup

```bash
npm install
cp .env.example .env
docker compose up --build
```

## Database

```bash
npx prisma migrate dev
npx prisma db seed
npx prisma migrate reset
```

Reset the local database only when data is disposable.

## Secret rotation

Generate a new access secret and refresh secret, update the environment, and restart the API. Existing refresh sessions should be expected to be invalidated after a refresh-secret rotation.

## Troubleshooting

- `docker compose ps`: verify service health.
- `docker compose logs postgres`: inspect database startup.
- `docker compose logs redis`: inspect Redis startup.
- `docker compose down -v`: remove disposable local data and volumes.
