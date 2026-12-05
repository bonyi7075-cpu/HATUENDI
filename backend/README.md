# HATUENDI API

NestJS API backed by PostgreSQL and Prisma.

## Local setup

1. Use Node.js 20.11 or newer.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Create a PostgreSQL database.
4. Install dependencies and generate the Prisma client:

```sh
npm install
npm run prisma:generate
```

5. Generate and review the initial migration as described in
   [prisma/migrations/README.md](prisma/migrations/README.md), then apply it:

```sh
npm run prisma:migrate:dev
npm run start:dev
```

The API is served under `/api/v1`; the health endpoint is
`/api/v1/health`.

## Initial administrator

Public registration always creates a CUSTOMER. To create the first SUPER_ADMIN,
run the one-time bootstrap command from a trusted environment after migrations have
been applied:

```sh
BOOTSTRAP_ADMIN_EMAIL=admin@example.com \\\
BOOTSTRAP_ADMIN_PASSWORD='use-a-unique-password-of-at-least-16-characters' \\\
BOOTSTRAP_ADMIN_FIRST_NAME='Platform' \\\
BOOTSTRAP_ADMIN_LAST_NAME='Administrator' \\\
npm run admin:bootstrap
```

Supply the password through your deployment secret manager rather than shell history
where possible. The command refuses to overwrite or promote an existing account.
Do not expose this command as an HTTP endpoint.

## Security baseline

- Passwords are hashed with Argon2id.
- Session cookies are HTTP-only and session tokens are stored as SHA-256 hashes.
- API requests are rate-limited globally; tune the limit for production traffic.
- CORS is restricted to the configured `WEB_ORIGINS` allowlist.
- Secrets belong in a secret manager, never in source control.
- Payment callbacks must be authenticated and verified by provider adapters before
  an order can become paid. No payment provider is considered live until merchant
  credentials and end-to-end callback tests are configured.

## Current implementation boundary

Authentication and administrator-only draft event/ticket-type publishing endpoints
are present. Checkout, payment adapters, ticket QR issuance/check-in, refunds, full
event administration, and production infrastructure are separate implementation
milestones. The API must not be advertised as production ticketing until those flows,
database migrations, and operational controls have been completed and tested.
