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
