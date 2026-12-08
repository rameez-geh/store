# System Overview

Store uses a modular monolith: a NestJS 12 API (native ESM) on Node.js 24, PostgreSQL 18 through Prisma 7 (pg driver adapter), and a React web application.

- All API routes are served under `/api`.
- Sessions and revocation live in PostgreSQL (ADR 0005). There is no Redis.
- Object storage (for calibration certificates) is added only when Phase 6 needs it.
- Deployment target: the company's on-premises server, behind a TLS reverse proxy, with containers built from `apps/api/Dockerfile`.
