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

Liveness reports whether the API process is responding. Readiness performs a database query and returns HTTP 503 if PostgreSQL is unavailable.

## Database changes

Create a development migration after editing the Prisma schema:

    npm run prisma:migrate:dev -- --name describe_change

Deploy committed migrations in staging/production:

    npm run prisma:migrate:deploy

Do not use prisma db push for shared or production environments. Commit schema and migration changes together.

## Checks

    npm run prisma:generate
    npm run typecheck
    npm test
    npm run build

## Local database credentials

The Compose file uses a development-only password. Never reuse it outside a local workstation. Production credentials must be stored in the deployment secret manager.

## Current data model

- Users and account status
- Organisations and verification state
- Organisation memberships and scoped roles
- Organisation verification submissions and review records
- Hashed refresh-session token records
- Append-only audit event records

Authentication endpoints and account lifecycle workflows are the next implementation step. The presence of identity tables does not yet mean login or registration is enabled.
