# HATUENDI

HATUENDI is an event discovery, ticketing and event-operations platform being built for Kenya and the wider African live-entertainment market. The initial commercial model is a **10% commission per ticket**, with KES and USD support. Pesapal is the selected hosted payment gateway for M-Pesa and card checkout.

## Platform scope

- Public event discovery and customer accounts.
- Verified organiser onboarding and organisation membership.
- Event draft creation, administrator review and publishing.
- Ticket categories, inventory reservations, hosted checkout and QR ticket issuance.
- Customer ticket wallet and online gate scanning.
- Organiser finance reporting, double-entry ledger, refunds and settlement requests.
- Event readiness, run-of-show, staff assignment, incident log and venue zones.
- Platform administrator queues for organiser/event review, refunds and settlements.
- Private verification document storage and ClamAV scanning worker.

## Repository layout

- `src/` — React/Vite customer, organiser, administrator and gate-scanner web experience.
- `apps/api/` — NestJS API, Prisma schema and PostgreSQL migrations.
- `apps/scanner/` — ClamAV-backed private document scanning worker.
- `docs/` — architecture, security and deployment runbooks.

## Local development

Requires Node.js 22+, npm, Docker and Docker Compose.

### 1. Start PostgreSQL and API

```bash
cd apps/api
cp .env.example .env
docker compose up -d
npm install
npm run prisma:generate
npm run prisma:migrate:dev
npm run start:dev
```

The API listens on `http://localhost:4000`. Health checks:
- `http://localhost:4000/api/v1/health`
- `http://localhost:4000/api/v1/health/ready`

The local email provider writes verification links to the API console. This provider is blocked in production.

### 2. Start the web application

In the repository root:

```bash
cp .env.example .env.local
npm install
npm run dev
```

The Vite site runs at `http://localhost:3000`. The root `.env.example` points `VITE_API_BASE_URL` at `http://localhost:4000/api/v1`. The API `.env` defaults its `CORS_ORIGINS` and `APP_BASE_URL` to `http://localhost:3000`.

### 3. Configure payment sandbox

Set the Pesapal sandbox consumer key, consumer secret and IPN ID in the API environment. Register the public HTTPS IPN endpoint with Pesapal and use the returned IPN ID. Localhost callbacks are not reachable by Pesapal; use a secure staging tunnel or deployed staging API for end-to-end provider tests.

### 4. Configure private verification storage and scanner

Set the S3-compatible private bucket variables and `DOCUMENT_SCANNER_WEBHOOK_SECRET` in the API environment. Copy `apps/scanner/.env.example` to `apps/scanner/.env`, set the same scanner secret and a scanner-reachable `API_BASE_URL`, then run:

```bash
cd apps/scanner
docker compose up -d --build
```

Keep the bucket private and configure its CORS policy for the web origin. The scanner must be healthy before any organisation documents can be approved. See [the API runbook](apps/api/README.md) and [deployment runbook](docs/DEPLOYMENT_RUNBOOK.md).

## Web routes

- `/` — public discovery and HATUENDI information.
- `/account` — registration, sign-in, event checkout and ticket wallet.
- `/verify-email` — email verification callback.
- `/organiser` — organiser command centre.
- `/admin` — platform administration (server-side allowlist enforced).
- `/gate` — online camera/manual ticket scanner for assigned gate staff.

## CI

GitHub Actions validates:
- API: Prisma schema, Prisma client generation, TypeScript type-check, unit tests and NestJS build.
- Web: frontend TypeScript lint and Vite production build.

## Production launch gates

See [the production go-live checklist](docs/GO_LIVE_CHECKLIST.md) for the external credentials, cloud resources, security controls and operational sign-offs required before launch.

## Delivery and release status

Implementation is organised as stacked draft pull requests. Review and merge them in dependency order; do not merge a child branch before its parent. Current draft PRs:

1. [#4 Platform foundation](https://github.com/bonyi7075-cpu/HATUENDI/pull/4)
2. [#5 API foundation](https://github.com/bonyi7075-cpu/HATUENDI/pull/5)
3. [#6 Database and identity](https://github.com/bonyi7075-cpu/HATUENDI/pull/6)
4. [#7 Authentication](https://github.com/bonyi7075-cpu/HATUENDI/pull/7)
5. [#8 Organiser onboarding](https://github.com/bonyi7075-cpu/HATUENDI/pull/8)
6. [#9 Event approval and publishing](https://github.com/bonyi7075-cpu/HATUENDI/pull/9)
7. [#10 Ticketing and Pesapal checkout](https://github.com/bonyi7075-cpu/HATUENDI/pull/10)
8. [#11 Customer web experience](https://github.com/bonyi7075-cpu/HATUENDI/pull/11)
9. [#12 Finance, refunds and settlements](https://github.com/bonyi7075-cpu/HATUENDI/pull/12)
10. [#14 Event operations and safety coordination](https://github.com/bonyi7075-cpu/HATUENDI/pull/14)
11. [#13 Organiser and admin portals](https://github.com/bonyi7075-cpu/HATUENDI/pull/13)
12. [#15 Private verification storage, ClamAV scanning and gate QR scanner](https://github.com/bonyi7075-cpu/HATUENDI/pull/15)
13. [#17 Password recovery and session revocation](https://github.com/bonyi7075-cpu/HATUENDI/pull/17)

PR #16 is an earlier duplicate event-lifecycle attempt and is not part of the canonical delivery chain; PR #9 is the event implementation used by the ticketing and later platform milestones.

**This repository is not yet a production deployment.** Cloud resources, DNS, live Pesapal merchant credentials, verified email sender, object-storage bucket, scanner service, production secrets, backups, monitoring, legal policies and end-to-end acceptance testing require authorised setup. Do not accept real payments or sell public tickets until those launch gates are complete.
