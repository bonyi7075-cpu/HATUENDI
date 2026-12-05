# HATUENDI

HATUENDI is an event discovery, nightlife promotion, event operations and ticketing
platform. The original React marketing frontend is retained and extended with a
customer account experience, administrative dashboard and a NestJS API.

## Product rules

- Only HATUENDI administrators can create and publish events.
- Ticket sales support KES and USD. Each order uses one currency only.
- The platform commission is 10% of the ticket gross and is snapshotted per sale.
- M-Pesa is handled through Safaricom Daraja STK Push for KES.
- Card checkout is handled through Flutterwave hosted checkout.
- Tickets are HMAC-signed QR codes; only SHA-256 token hashes are stored.
- Door staff validate tickets online. Duplicate check-in is rejected.
- A payment is not considered successful because a browser redirects; provider
  callbacks are verified server-side before tickets are issued.

## Repository structure

- `src/`: React 19 + TypeScript + Vite frontend.
- `src/customer/Account.tsx`: customer registration, event selection, checkout,
  order history and QR ticket portal.
- `src/admin/AdminDashboard.tsx`: role-aware event, venue, finance, staff,
  audit and door check-in dashboard.
- `backend/`: NestJS API, Prisma data model, PostgreSQL migrations and provider
  integrations.
- `docs/`: architecture, implementation plan and local development notes.
- `infra/terraform/`: AWS deployment baseline.
- `deploy/`: Nginx configuration for the frontend container.

## Local development

Requirements: Docker Engine and Docker Compose plugin.

```sh
docker compose up --build
```

- Web: http://localhost:3000
- API health: http://localhost:4000/api/v1/health
- PostgreSQL: localhost:5432

The Compose stack creates PostgreSQL, applies committed migrations and starts the
API and frontend. It uses local-only database and QR signing secrets. Do not reuse
them outside local development. Provider credentials are not included; configure
Daraja/Flutterwave sandbox credentials in an untracked `backend/.env` and provide
public HTTPS callback URLs before testing payment callbacks.

See [local development guide](docs/LOCAL-DEVELOPMENT.md) and
[API setup/security notes](backend/README.md).

## Roles

- `SUPER_ADMIN`: full platform control and staff role management.
- `ADMIN`: event and platform administration.
- `FINANCE`: orders, payments, refunds and financial reporting.
- `EVENT_OPERATIONS`: event operations, venue and order visibility.
- `DOOR_STAFF`: ticket validation and check-in.
- `CUSTOMER`: event discovery, orders and personal tickets.

Public registration always creates a `CUSTOMER`. The initial Super Admin is
provisioned using the one-time backend bootstrap command, never public signup.

## Verification

GitHub Actions validates:

- Frontend lint, production build and tests.
- Prisma schema validation and migrations against a disposable PostgreSQL 16
  database.
- Backend QR-token tests, TypeScript typecheck and production build.
- Frontend and API Docker image builds.
- Terraform initialization and validation without applying cloud resources.

## Production deployment

The AWS baseline uses a public HTTPS ALB, private ECS Fargate services, private
RDS PostgreSQL, ECR, S3, CloudWatch and Secrets Manager. See
[Terraform deployment guide](infra/terraform/README.md).

The production deployment workflow is manual-only and uses GitHub OIDC. It is
restricted to the `main` branch. AWS resources, DNS/ACM, merchant accounts,
verified SES sender identity, GitHub OIDC permissions and secrets must be configured
by the repository owner before deployment.

## Production readiness

The codebase includes payment initiation and verification, order inventory
reservations, QR ticket issuance/check-in, staff controls, audit logging and
finance-controlled refunds, email verification and password recovery. It is **not yet approved for live ticket sales**:
Daraja/Flutterwave sandbox acceptance tests, payment settlement reconciliation,
late-payment handling, refund settlement confirmation, durable email outbox/retries, broader end-to-end/security testing, cloud
provisioning, monitoring and backup/restore rehearsals remain launch prerequisites.

All platform implementation work is currently on the chained draft pull requests.
Review and merge them in order: PR #1 (platform foundation), PR #2 (database
foundation), then PR #3 (customer/admin/payment workflows). The `main` branch is
preserved until those reviews are approved.
