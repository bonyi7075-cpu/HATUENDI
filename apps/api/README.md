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
