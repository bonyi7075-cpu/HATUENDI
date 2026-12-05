# HATUENDI API

Standalone NestJS API. The existing React/Vite application remains at the repository root.

## Requirements

- Node.js 20.11+
- npm
- PostgreSQL 15+

## Local development

From the repository root:

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate:dev
npm run start:dev
```

The API listens on port 4000. Health check: `GET http://localhost:4000/api/v1/health`.

## Scripts

- `npm run start:dev` — watch mode
- `npm run build` — compile service
- `npm run typecheck` — TypeScript validation
- `npm run prisma:generate` — generate Prisma client
- `npm run prisma:migrate:dev` — apply local development migrations
- `npm run prisma:migrate:deploy` — apply committed migrations in deployment
- `npm run prisma:studio` — inspect local database

## Current scope

The Prisma domain schema and database service are being introduced. Authentication, admin permission guards, event CRUD, payment processing, ticket issuance and check-in endpoints are not yet complete. Do not expose the API as a production ticketing service until those controls and tests are implemented.
