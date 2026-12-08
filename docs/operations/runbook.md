# Operations Runbook

## Local startup

```bash
npm install
cp .env.example .env
docker compose up --build
```

## Database

```bash
npm run db:migrate --workspace=@store/api   # development only
npm run db:deploy --workspace=@store/api    # apply committed migrations
```

In containers, run the image's `migrate` target as a one-off job before starting a new API version. The API never migrates on start-up.

Reset the local database only when its data is disposable (`docker compose down -v`).

## SUPERADMIN bootstrap

The SUPERADMIN can only be created, or have its password reset, on the server. The command prompts for the password without echoing it:

```bash
docker compose exec api node dist/cli/superadmin.js create <email> <name>
docker compose exec api node dist/cli/superadmin.js reset-password
```

A reset ends every SUPERADMIN session. Either way, the password must be changed at the next sign-in. Outside production, `SUPERADMIN_PASSWORD` skips the prompt.

## Health

- `GET /api/health/live`: the process is up (used by the container `HEALTHCHECK`).
- `GET /api/health/ready`: the database is reachable.

## Logs

In production the API writes JSON lines to stdout. Every response carries an `x-request-id`, and unhandled errors log the same id.

## Reverse proxy

Set `TRUST_PROXY_HOPS` to the number of proxies in front of the API (usually `1`) so client IPs and secure cookies work.

## Secret rotation

Generate a new access secret and refresh secret, update the environment, and restart the API. Expect existing refresh sessions to be invalidated after a refresh-secret rotation.

## Troubleshooting

- `docker compose ps`: verify service health.
- `docker compose logs postgres`: inspect database startup.
- `docker compose logs migrate`: inspect migration output.
- `docker compose down -v`: remove disposable local data and volumes.
