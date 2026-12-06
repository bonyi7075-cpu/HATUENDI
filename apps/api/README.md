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
- POST /api/v1/auth/forgot-password — request a password reset link (generic response prevents account enumeration).
- POST /api/v1/auth/reset-password — consume a one-use, one-hour reset token, change the password and revoke all active sessions.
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

- Browser clients should use the `/auth/web/*` endpoints, which keep rotating refresh tokens in HttpOnly, SameSite=Lax cookies (Secure in staging/production) and return only short-lived access tokens to JavaScript. Native clients may use the explicit token-pair endpoints.
- Add rate limiting and abuse controls before public launch.
- Configure a strong random JWT_ACCESS_SECRET through the deployment secret manager.
- Do not use the local Compose password in production.
- Registration and login are not a substitute for organiser verification; organisation approval remains a separate workflow.

## Organiser Command Centre

All endpoints require a verified, active user access token in the `Authorization: Bearer <accessToken>` header.

- POST `/api/v1/organisations` — create an organisation; the creator receives the OWNER membership.
- GET `/api/v1/organisations/mine` — list organisations where the caller has an active membership.
- GET `/api/v1/organisations/:organisationId` — view an organisation the caller belongs to.
- GET `/api/v1/organisations/:organisationId/members` — list active organisation members for event staffing.
- POST `/api/v1/organisations/:organisationId/verification` — submit verification document storage keys (OWNER or ADMIN only).
- GET `/api/v1/admin/organisation-verifications/pending` — platform-admin queue.
- POST `/api/v1/admin/organisation-verifications/:verificationId/review` — approve or reject a pending submission.

Platform administration is restricted by the server-side `HATUENDI_ADMIN_USER_IDS` comma-separated allowlist. Populate it with trusted, verified operator user IDs in the deployment secret/configuration store; do not expose it to clients. The organisation verification API accepts private object-storage keys, not public URLs. A private upload service, malware scanning, retention policy and signed-download workflow must be configured before accepting real identity documents. Do not store identity documents in a public bucket.

Organisation verification is separate from account email verification. Approval changes the organisation status to VERIFIED; rejection records reviewer notes and marks the organisation REJECTED. All create, submit and review actions are written to the audit log.

## Event management and publishing

Event creation is restricted to active event-management members of a VERIFIED organisation. Organisers can save drafts, edit draft/rejected event details and submit an event for HATUENDI review. Organisers cannot approve or publish events.

- POST `/api/v1/organisations/:organisationId/events` — create a draft with venue, artists and ticket categories.
- GET `/api/v1/organisations/:organisationId/events` — list the organisation's events.
- PATCH `/api/v1/events/:eventId` — edit a draft or rejected event's basic details.
- POST `/api/v1/events/:eventId/submit` — submit for platform review.
- GET `/api/v1/admin/events/pending` — platform administrator review queue.
- POST `/api/v1/admin/events/:eventId/review` — approve or reject with notes.
- POST `/api/v1/admin/events/:eventId/publish` — publish an approved event. This endpoint is protected by the platform administrator allowlist.
- GET `/api/v1/public/events?city=Nairobi` — discover published future events.
- GET `/api/v1/public/events/:slug` — public event details.

Ticket prices are stored as integer minor currency units (KES cents or USD cents); the API does not use floating-point money. This milestone defines ticket categories and inventory but does not yet process payments or issue tickets. Payment provider callbacks, ticket reservation/expiry, anti-oversell concurrency controls and QR admission are separate milestones.

## Ticket checkout, payments and gate admission

Ticket checkout is authenticated. Prices are calculated on the server from published event ticket categories; clients cannot submit ticket prices or commission values. Inventory is reserved transactionally to prevent overselling. Orders expire after 15 minutes, and the API releases reservations from expired orders.

The platform commission is fixed at 10% per ticket (1,000 basis points). The order stores gross ticket value, commission and organiser net separately. Money is stored as integer minor units (cents) for both KES and USD.

- POST `/api/v1/payments/orders` — reserve ticket inventory and create a Pesapal hosted checkout.
- GET `/api/v1/payments/orders/:reference` — read the authenticated buyer's order status.
- GET `/api/v1/tickets/mine` — list purchased tickets and signed QR payloads.
- POST `/api/v1/gate/events/:eventId/scan` — validate and atomically redeem a ticket for authorised organisation gate staff, owners or admins.
- POST `/api/v1/payments/pesapal/ipn` — Pesapal IPN endpoint; register this exact public HTTPS URL as a POST IPN in the Pesapal merchant portal and set the returned ID as `PESAPAL_IPN_ID`.
- GET `/api/v1/payments/pesapal/callback` — browser return URL; the server reconciles status and redirects to the configured app checkout result page.

### Payment and production configuration

Configure `PESAPAL_ENV`, `PESAPAL_CONSUMER_KEY`, `PESAPAL_CONSUMER_SECRET`, `PESAPAL_IPN_ID`, `PUBLIC_API_URL`, and a stable `TICKET_QR_SECRET` of at least 32 characters using a secret manager. Pesapal's hosted checkout displays the methods enabled for the merchant account. Confirm card/mobile-money methods and KES/USD acceptance with Pesapal before enabling live sales. The sandbox is the default.

The IPN and browser callback are treated only as notifications. HATUENDI queries Pesapal's transaction-status endpoint and checks merchant reference, amount and currency before issuing tickets. A late payment for an expired reservation is moved to `REFUND_PENDING` and does not issue tickets. Payment reversals invalidate tickets. A scheduled worker in the API expires reservations; production deployments must keep at least one worker instance running and monitor failed expiry jobs.

QR tokens are HMAC-signed and are not stored in plaintext. Keep `TICKET_QR_SECRET` stable; rotating it invalidates previously issued QR payloads unless a key-version migration is implemented. Do not put provider secrets or QR signing keys in client applications.

## Browser customer experience

The React application uses `VITE_API_BASE_URL` (the API origin plus `/api/v1`) to enable live event discovery, email verification, browser sign-in, ticket checkout and the customer ticket wallet. Configure `CORS_ORIGINS` to the exact deployed web origin(s) and `APP_BASE_URL` to the public website origin.

Browser authentication uses:
- POST `/api/v1/auth/web/login` — sign in and set a rotating HttpOnly refresh cookie.
- POST `/api/v1/auth/web/refresh` — rotate the refresh cookie and return a short-lived access token.
- POST `/api/v1/auth/web/logout` — revoke the refresh session and clear the cookie.

The cookie is HttpOnly, SameSite=Lax and scoped to `/api/v1/auth/web`; it is Secure outside development/test. Browser refresh/logout requests validate the Origin against `CORS_ORIGINS`. The frontend keeps the access token in memory and refreshes after a page reload. Do not persist refresh tokens in localStorage or sessionStorage.

## Refunds, finance ledger and organiser settlements

- POST `/api/v1/payments/orders/:reference/refund-requests` — buyer requests a full refund before the event starts.
- GET `/api/v1/admin/refunds/pending` — HATUENDI administrator refund queue.
- POST `/api/v1/admin/refunds/:refundId/review` — approve/reject; approval submits the full refund request to Pesapal.
- GET `/api/v1/organisations/:organisationId/finance/summary` — paid sales, commission, organiser net and attendance counts.
- POST `/api/v1/organisations/:organisationId/settlements` — OWNER, ADMIN or FINANCE member requests a settlement for a KES/USD period of up to 90 days.
- GET `/api/v1/organisations/:organisationId/settlements` — organisation settlement history.
- GET `/api/v1/admin/settlements/pending` — platform administrator settlement queue.
- POST `/api/v1/admin/settlements/:settlementId/review` — approve/reject a settlement.
- POST `/api/v1/admin/settlements/:settlementId/mark-paid` — record a completed external payout reference and post the settlement journal.

A buyer refund request is full-order only in this release. HATUENDI administrator approval submits the request to Pesapal; an HTTP acceptance means the provider received the request, not that funds have reached the customer. The refund is marked complete only after provider transaction status is reconciled as reversed. Provider refund rules may restrict partial refunds and mobile-money refunds; this workflow submits the full original amount.

The ledger uses balanced double-entry journal entries for ticket sales, payment reversals/refunds and recorded organiser payouts. Core postings are payment-provider clearing, organiser payable, HATUENDI commission revenue, customer refund payable and payout bank cash. Settlement requests include paid orders that have not already been included in a settlement batch. Payout execution is still an external finance operation; the API records the payout reference and journals it but does not move money to bank accounts automatically. Reconcile provider statements and bank evidence before marking a payout paid.

## Event operations and safety coordination

The operations API provides record-keeping and coordination tools; it does not replace licensed safety professionals, venue management, emergency services or an event-specific safety plan.

- GET `/api/v1/events/:eventId/operations` — event operations dashboard (OWNER/ADMIN/EVENT_MANAGER).
- GET/POST `/api/v1/events/:eventId/readiness` — list/create readiness tasks.
- PATCH `/api/v1/events/:eventId/readiness/:taskId` — update task status.
- GET/POST `/api/v1/events/:eventId/run-of-show` — run-of-show schedule.
- PATCH `/api/v1/events/:eventId/run-of-show/:itemId` — update schedule item status.
- GET/POST `/api/v1/events/:eventId/staff` — list/assign event staff; target users must already have active organisation membership.
- POST `/api/v1/events/:eventId/staff/:assignmentId/revoke` — revoke an assignment.
- GET/POST `/api/v1/events/:eventId/incidents` — view/report incidents. High and critical severity records are automatically marked for escalation.
- PATCH `/api/v1/events/:eventId/incidents/:incidentId` — acknowledge, resolve or update an incident; event managers or the assigned responder can update.
- GET/POST `/api/v1/events/:eventId/zones` — view/create venue zones. If venue capacity is known, total zone capacity cannot exceed it.

Readiness, run-of-show, staffing, incident and zone changes are permission-checked and audited. Staff must be assigned to the event to use gate scanning; a revoked gate assignment cannot scan tickets. The operations dashboard shows readiness completion, open/high-priority incidents, ticket issuance/check-ins and active staff. Incident reporting is a workflow record, not emergency dispatch; emergency response procedures and contacts must be defined outside the software.

## Private organisation verification documents

The verification upload flow uses presigned PUT/GET URLs for a private S3-compatible bucket. The API generates opaque keys under `verification/<organisationId>/<userId>/`; callers cannot choose object keys. Uploads are limited to PDF/JPEG/PNG and 10 MB per file. Submission performs a server-side HEAD check of object existence, size and content type.

- POST `/api/v1/organisations/:organisationId/verification/upload-url` — obtain a five-minute presigned PUT URL and storage key.
- POST `/api/v1/organisations/:organisationId/verification` — submit uploaded keys; the scan status becomes `PENDING_SCAN`.
- POST `/api/v1/internal/verification-documents/:verificationId/scan-result` — trusted malware scanner callback with header `x-hatuendi-scanner-secret` and body `{"status":"CLEAN" | "INFECTED"}`.
- GET `/api/v1/admin/organisation-verifications/:verificationId/documents` — administrator-only five-minute presigned GET links, available only after scan status is CLEAN.
- POST `/api/v1/admin/organisation-verifications/:verificationId/review` — approval/rejection is blocked until every document has been marked CLEAN.

Configure `OBJECT_STORAGE_ENDPOINT`, `OBJECT_STORAGE_REGION`, `OBJECT_STORAGE_BUCKET`, `OBJECT_STORAGE_ACCESS_KEY`, `OBJECT_STORAGE_SECRET_KEY` and optionally `OBJECT_STORAGE_SESSION_TOKEN`. Configure `DOCUMENT_SCANNER_WEBHOOK_SECRET` with a high-entropy secret of at least 32 characters. Configure the bucket CORS policy to allow PUT from the exact web origin and the required Content-Type header; keep bucket public access blocked.

**Important:** the API provides the authenticated callback contract but does not include or deploy a malware-scanning worker. A trusted scanner (for example, a separately operated ClamAV/GuardDuty-backed worker) must inspect every uploaded object and call the callback only after scanning all files. Until that worker and its alerting/retry path are deployed, submissions remain PENDING_SCAN and administrators cannot approve them. Configure lifecycle deletion for abandoned uploads and quarantined infected files under the applicable retention policy.

### ClamAV scanner worker

A polling scanner worker is included under `apps/scanner`. It claims pending verification submissions through the authenticated internal manifest endpoint, downloads each document using a short-lived private URL, scans bytes through ClamAV's INSTREAM protocol and reports CLEAN only when every file is clean. Infected submissions are marked INFECTED; transient scanner/network errors leave the lease to expire so the item can be retried.

For local/staging setup:

1. Copy `apps/scanner/.env.example` to `apps/scanner/.env`.
2. Set `API_BASE_URL` to an API address reachable from Docker and set the same 32+ character `DOCUMENT_SCANNER_WEBHOOK_SECRET` configured on the API.
3. Run `cd apps/scanner && docker compose up -d --build`.
4. Confirm the ClamAV health check passes and scanner logs show polling activity.
5. Upload a harmless test PDF and verify it transitions from PENDING_SCAN to CLEAN. Use the official EICAR test file only in an isolated test environment to validate quarantine; never use real malware.
6. Confirm the admin console exposes signed document links only for CLEAN submissions.

The worker uses a 30-minute scan lease and retries after lease expiry on failure. Run at least one scanner replica, monitor its logs/health, keep ClamAV signatures current, and alert on aged PENDING_SCAN records. The scanner is a separate service and is not started automatically with the API.

## Gate scanning

- GET `/api/v1/gate/events` — list events for which the signed-in user has an active GATE_STAFF assignment.
- POST `/api/v1/events/:eventId/scan` — validate a signed ticket payload and atomically redeem a VALID ticket as USED.

The web scanner is available at `/gate`. It supports camera QR detection in compatible browsers and manual payload entry as a fallback. Camera use requires HTTPS and permission. Each scan requires a live API connection; offline scanning is not implemented. Organisers assign staff from the event operations portal. Revoked assignments immediately lose scanning access. A repeated scan is rejected as ALREADY_SCANNED.

### Production configuration gates

Production startup fails closed unless live Pesapal credentials/IPN, public API URL, trusted administrator allowlist, QR signing secret, verified Resend sender, HTTPS private object storage and scanner webhook secret are configured. The local-only QR secret in `.env.example` must never be reused in staging or production. Keep all provider and storage credentials in the deployment secret manager, not in Git.
