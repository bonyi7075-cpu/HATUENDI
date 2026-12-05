# HATUENDI API

NestJS API backed by PostgreSQL and Prisma.

## Local setup

1. Use Node.js 20.11 or newer.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Create a PostgreSQL database.
4. Install dependencies, generate Prisma Client and apply committed migrations:

```sh
npm install
npm run prisma:generate
npm run prisma:migrate:deploy
npm run start:dev
```

The API is served under `/api/v1`; the health endpoint is
`/api/v1/health`. The initial PostgreSQL migration is committed under
`prisma/migrations`. CI applies it to a clean PostgreSQL 16 service.

## Initial administrator

Public registration always creates a CUSTOMER. To create the first SUPER_ADMIN,
run the one-time bootstrap command from a trusted environment after migrations
have been applied:

```sh
BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
BOOTSTRAP_ADMIN_PASSWORD='use-a-unique-password-of-at-least-16-characters' \
BOOTSTRAP_ADMIN_FIRST_NAME='Platform' \
BOOTSTRAP_ADMIN_LAST_NAME='Administrator' \
npm run admin:bootstrap
```

Use a deployment secret manager rather than shell history where possible.
The command refuses to overwrite or promote an existing account. Never expose
this command as an HTTP endpoint.

## Implemented API workflows

- Customer registration/login, opaque server-side sessions and logout.
- Role-guarded event and venue administration; public event discovery.
- Customer orders with currency checks and transactional inventory reservations.
- Scheduled expiry and cancellation of unpaid reservations.
- Daraja STK Push for KES and Flutterwave hosted checkout for KES/USD.
- Provider callback handling and server-side verification before settlement.
- Commission ledger entries and automatic QR ticket issuance after verified payment.
- Customer ticket retrieval and online, duplicate-safe door check-in.
- Admin overview, orders, payment reporting, staff access and audit-log endpoints.
- Finance-controlled full-refund requests, approval/rejection tracking and ticket/inventory reversal after a provider refund reference is recorded.

## Security and operational controls

- Passwords use Argon2id; session tokens are stored as SHA-256 hashes in HTTP-only cookies.
- Authentication endpoints have stricter rate limits; API requests are globally throttled.
- Browser request origins and credentialed CORS are restricted to `WEB_ORIGINS`.
- QR bearer tokens are HMAC-signed and only their SHA-256 hashes are stored.
- Provider secrets and the QR signing key belong in a secret manager, never source control.
- A browser redirect never marks an order paid; callbacks must be independently verified.

## Not yet production-ready

No real merchant credentials have been configured and no live payment has been
executed. Before launch, complete Daraja sandbox and Flutterwave test transactions,
provider settlement reconciliation and full refund settlement reconciliation (Flutterwave refund requests are submitted by the API when configured, but Finance must confirm completion; Daraja refunds are processed manually), durable email outbox/retries, password reset and
email verification, comprehensive payment/security/e2e tests, production key
rotation, monitoring, backups and cloud deployment. Camera QR scanning uses the
browser BarcodeDetector where supported; manual token entry remains the fallback.
The online check-in API requires connectivity. Do not enable live payments until
provider-specific acceptance tests and reconciliation procedures are signed off.
