# HATUENDI API

NestJS API foundation for the HATUENDI live-entertainment platform.

## Requirements
- Node.js 22 or newer
- npm
- Docker with the Compose plugin (for local PostgreSQL)

## Local setup

    cd apps/api
    cp .env.example .env
    docker compose up -d postgres
    npm install
    npm run prisma:generate
    npm run prisma:migrate:deploy
    npm run start:dev

The API listens on port 4000 by default.

- Liveness: http://localhost:4000/api/v1/health
- Readiness: http://localhost:4000/api/v1/health/ready

## Authentication endpoints

- POST /api/v1/auth/register — create an account and send an email verification link.
- POST /api/v1/auth/verify-email — consume a one-time verification token.
- POST /api/v1/auth/resend-verification — request a fresh verification link.
- POST /api/v1/auth/login — issue a short-lived access token and rotating refresh token.
- POST /api/v1/auth/refresh — rotate a refresh token; the previous token is invalidated.
- POST /api/v1/auth/logout — revoke a refresh token.
- GET /api/v1/auth/me — return the authenticated account profile.

Passwords are hashed with Argon2id. Refresh and email-verification tokens are random opaque values; only SHA-256 hashes are stored. Access tokens are signed JWTs with a 15-minute lifetime. Refresh tokens expire after 30 days and rotate on use.

## Email delivery

For local development, EMAIL_PROVIDER=console prints a verification URL to the API log. This mode is rejected in production.

For production, configure EMAIL_PROVIDER=resend, RESEND_API_KEY, EMAIL_FROM and APP_BASE_URL. The sender domain must be verified with the email provider before live use.

## Database changes

Create a development migration after editing the Prisma schema:

    npm run prisma:migrate:dev -- --name describe_change

Deploy committed migrations in staging/production:

    npm run prisma:migrate:deploy

Do not use prisma db push for shared or production environments.

## Security notes

- Store refresh tokens in secure client-side storage; browser production clients should use HttpOnly, Secure, SameSite cookies.
- Add rate limiting and abuse controls before public launch.
- Configure a strong random JWT_ACCESS_SECRET through the deployment secret manager.
- Do not use the local Compose password in production.
- Registration and login are not a substitute for organiser verification; organisation approval remains a separate workflow.

## Organiser Command Centre

All endpoints require a verified, active user access token in the `Authorization: Bearer <accessToken>` header.

- POST `/api/v1/organisations` — create an organisation; the creator receives the OWNER membership.
- GET `/api/v1/organisations/mine` — list organisations where the caller has an active membership.
- GET `/api/v1/organisations/:organisationId` — view an organisation the caller belongs to.
- POST `/api/v1/organisations/:organisationId/verification` — submit verification document storage keys (OWNER or ADMIN only).
- GET `/api/v1/admin/organisation-verifications/pending` — platform-admin queue.
- POST `/api/v1/admin/organisation-verifications/:verificationId/review` — approve or reject a pending submission.
- POST `/api/v1/admin/organisation-verifications/:organisationId/payment-subaccount` — attach a Flutterwave subaccount ID after off-platform payout-account KYC and verification.

Platform administration is restricted by the server-side `HATUENDI_ADMIN_USER_IDS` comma-separated allowlist. Populate it with trusted, verified operator user IDs in the deployment secret/configuration store; do not expose it to clients. The organisation verification API accepts private object-storage keys, not public URLs. A private upload service, malware scanning, retention policy and signed-download workflow must be configured before accepting real identity documents. Do not store identity documents in a public bucket.

Organisation verification is separate from account email verification. Approval changes the organisation status to VERIFIED; rejection records reviewer notes and marks the organisation REJECTED. All create, submit and review actions are written to the audit log.

## Event creation and approval

- POST `/api/v1/events/organisations/:organisationId` — create a draft for a verified organisation (OWNER, ADMIN or EVENT_MANAGER).
- GET `/api/v1/events/organisations/:organisationId/mine` — list that organisation's events.
- GET `/api/v1/events/:eventId/mine` — retrieve an event with membership access.
- POST `/api/v1/events/:eventId/submit` — submit a draft or rejected event for platform review.
- GET `/api/v1/admin/events/pending` — platform-admin review queue.
- POST `/api/v1/admin/events/:eventId/review` — approve or reject a pending event.
- POST `/api/v1/events/:eventId/publish` — publish an approved event.
- GET `/api/v1/events/upcoming?city=Nairobi` — public listing of published upcoming events.

Event dates are stored as UTC instants; the timezone field preserves the organiser's intended display timezone. Event creation requires a verified organisation. Ticket inventory and checkout are deliberately separate milestones and are not implied by event publication.

## Ticket inventory and reservations

- POST `/api/v1/events/:eventId/ticket-categories` — create ticket categories for a draft or approved event (OWNER, ADMIN or EVENT_MANAGER).
- GET `/api/v1/events/:eventId/ticket-categories` — list active ticket categories for a published event.
- POST `/api/v1/ticket-orders` — reserve inventory for an authenticated buyer; creates a 15-minute pending-payment order.
- GET `/api/v1/ticket-orders/:reference` — retrieve the caller's order.

Prices are stored in minor currency units (KES cents are not used for whole-KES pricing in the checkout adapter; configure the payment adapter's currency exponent explicitly; USD uses cents). The order reservation endpoint decrements inventory atomically and expired pending orders are released when inventory is next requested. A scheduled expiry worker, payment initiation/webhooks, ticket issuance and QR admission are subsequent milestones; an order reservation is not a paid ticket.

## Payments (Flutterwave)

Configure `FLW_SECRET_KEY`, `FLW_WEBHOOK_SECRET_HASH` and `FLW_REDIRECT_URL` in the deployment secret store. Register `POST /api/v1/webhooks/flutterwave` in the Flutterwave dashboard and use a high-entropy webhook secret hash. Never expose the secret key to the browser.

- POST `/api/v1/ticket-orders/:reference/payments` — create a hosted Flutterwave checkout link for the buyer.
- POST `/api/v1/webhooks/flutterwave` — validate the webhook secret, then independently verify the transaction with Flutterwave before marking an order paid.

The integration uses card and M-Pesa options for KES and card for USD. It applies a 10% platform commission through Flutterwave split-payment transaction charges. Each organisation must have a Flutterwave subaccount ID configured in `paymentSubaccountId` before checkout is enabled. This field must only be populated after payout-account verification and provider onboarding. Successful verified payments issue opaque ticket codes; late payments are marked `REFUND_REQUIRED` rather than issuing tickets. Refund execution, payouts, settlement reconciliation and dispute handling still require dedicated workflows and operational controls.

## Gate admission and QR check-in

- POST `/api/v1/gate/events/:eventId/check-in` — check in a ticket using its QR payload. Requires an active OWNER, ADMIN, EVENT_MANAGER or GATE_STAFF membership for the event's organisation.

The QR payload is an opaque high-entropy ticket code. The API stores its SHA-256 hash and uses an atomic state transition from ISSUED to USED to prevent duplicate admission. The event check-in window opens six hours before the scheduled start and closes at the event end. The buyer's order endpoint returns issued ticket codes for QR rendering; do not expose codes in public event responses.

## Financial ledger

Every provider-verified payment is posted to an append-only double-entry ledger in the same database transaction as the order state change. Normal sales debit PSP clearing and credit organiser payable (90%) plus HATUENDI commission revenue (10%). A payment received after an order expires is posted to customer refund payable and flagged `REFUND_REQUIRED`; no ticket is issued. Ledger amounts are integer minor units and every posting is balanced by construction. Provider settlement fees, payout execution, refund execution and reconciliation statements remain separate operational workflows.
