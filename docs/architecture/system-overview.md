# System Overview

Store uses a modular monolith: a NestJS 12 API (native ESM) on Node.js 24, PostgreSQL 18 through Prisma 7 (pg driver adapter), and a React web application.

- All API routes are served under `/api`.
- The web app is a static React build served by nginx (non-root). nginx forwards `/api` to the API, so browser and API share one origin and the SameSite=Strict refresh cookie works. The API trusts one proxy hop (`TRUST_PROXY_HOPS=1`) to see real client IPs.
- Sessions and revocation live in PostgreSQL (ADR 0005). There is no Redis.
- Object storage (for calibration certificates) is added only when Phase 6 needs it.
- Deployment target: the company's on-premises server, behind a TLS reverse proxy, with containers built from `apps/api/Dockerfile`.
