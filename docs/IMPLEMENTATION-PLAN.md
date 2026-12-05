# HATUENDI Implementation Plan

## Confirmed business configuration

| Setting | Initial value |
|---|---|
| Event publishing | HATUENDI administrators only |
| Commission | 10% per successful ticket sale; configurable |
| Supported ticket currencies | KES, USD |
| M-Pesa | Safaricom Daraja, KES |
| Card gateway | Flutterwave candidate; complete onboarding and technical validation before commitment |
| Ticket entry | Unique QR ticket, online server verification |
| Hosting | Cloud; AWS is the recommended production target pending region/cost validation |

## Milestone 1 — Repository and service foundation

**Goal:** Add a backend foundation without disrupting the existing public website.

Deliverables:
- Keep the existing React/Vite frontend at the repository root.
- Add a standalone NestJS service under `backend/`.
- Add environment-variable example and safe configuration defaults.
- Add versioned `GET /api/v1/health` endpoint.
- Add backend build, development and production scripts.
- Document local setup, architecture, deployment direction and implementation sequence.

Acceptance:
- Existing frontend files and Vite configuration remain untouched.
- Backend dependency and TypeScript configuration are explicit.
- API starts independently when dependencies are installed.
- Health endpoint returns a simple operational status without leaking environment details.
- No credentials or real provider keys are committed.

**Not yet delivered by this milestone:** PostgreSQL connectivity/migrations, user authentication, admin UI, event CRUD, checkout, payment processing, QR issuance or production deployment.

## Milestone 2 — Persistence and identity

- Add PostgreSQL and Prisma client integration.
- Introduce migrations for users, roles, permissions and sessions.
- Implement secure login/logout, session rotation and password reset.
- Seed the first SUPER_ADMIN through a controlled one-time process; never ship a default password.
- Enforce backend permissions and audit sensitive actions.

Acceptance: unauthorised users cannot access admin endpoints; role tests cover both allowed and denied operations.

## Milestone 3 — Events and content

- Add events, venues, artists, media and promotion models.
- Implement draft/review/published/cancelled/completed lifecycle.
- Restrict publishing to authorised HATUENDI administrators.
- Add public event discovery endpoints and connect existing React sections to the API.

Acceptance: only authorised administrators can publish; public users can view published events but cannot mutate them.

## Milestone 4 — Ticket inventory and checkout

- Add ticket types, orders, order items and time-limited inventory reservations.
- Enforce single-currency orders (KES or USD).
- Store amounts in integer minor units.
- Implement transaction-safe stock reservation and expiry.
- Store the 10% commission snapshot and ledger amount for each successful sale.

Acceptance: concurrent checkout cannot oversell inventory; historical commission values remain unchanged after rate updates.

## Milestone 5 — Payments and reconciliation

- Implement Daraja STK Push for KES.
- Validate Flutterwave merchant onboarding and card support for KES and USD, then implement through a provider adapter.
- Verify callbacks and provider transaction status server-side.
- Add idempotency, refunds, reversals and reconciliation.
- Keep test and production credentials isolated.

Acceptance: a forged browser redirect cannot create a paid order; duplicate callbacks cannot issue duplicate tickets.

## Milestone 6 — QR tickets and venue operations

- Issue individual cryptographically secure QR credentials only after confirmed payment.
- Build customer ticket wallet and staff scanner.
- Check event assignment and ticket state online.
- Make check-in atomic and duplicate-safe.

Acceptance: invalid, refunded, wrong-event and previously used tickets are rejected; valid tickets are admitted once.

## Milestone 7 — Admin workspace and business tools

- Add overview, events, ticket inventory, orders, customers, payments, commissions, refunds, staff, venues, artists, promotions, reports and audit log views.
- Add role-specific navigation while keeping server-side permissions authoritative.
- Add CSV exports with permission checks.

## Milestone 8 — Production readiness

- Add unit, integration, end-to-end and security tests.
- Load-test inventory reservation and QR check-in.
- Validate payment sandbox and refund flows.
- Configure cloud networking, secrets, backups, alerts and restore drills.
- Complete privacy, legal, tax and operational policy review.
- Deploy staging, run acceptance testing, then launch production.

## Initial provider and hosting recommendation

### Card gateway: Flutterwave as the first candidate

Flutterwave's Kenya documentation lists KES and USD among supported card transaction currencies, supports international cards subject to account enablement, and publishes Kenya pricing. This makes it a credible first candidate for HATUENDI's dual-currency card checkout. It is not an approval to launch: confirm merchant onboarding, settlement currency/bank account options, account limits, refunds, current fees and the exact USD collection/settlement path in writing.

M-Pesa should remain a dedicated Daraja integration in the architecture, independent of the card gateway. This gives HATUENDI direct control of the STK Push and callback workflow.

### Cloud: AWS as the production target

Use ECS Fargate for the API, RDS PostgreSQL for transactional data, S3/CloudFront for media, and managed secrets/logging. Compare Cape Town with other available regions using measured Kenya latency, service availability and a cost estimate. Start with a small staging footprint and budgets/alerts; scale only from observed load.

## Release gates

Do not launch real-money ticket sales until:
- Merchant accounts and payment methods are approved.
- Payment callbacks are signature-verified and idempotent.
- Order/inventory/payment transitions are transaction-safe.
- Refund and reconciliation procedures are tested.
- Commission, tax and gateway-fee treatment is documented.
- Staff access and QR duplicate-scan controls are tested.
- Backups and restoration have been exercised.
