# Database migrations

The PostgreSQL migrations are committed under this directory and correspond to
`schema.prisma`. The initial migration creates the platform schema; the subsequent
refund migration adds finance-controlled full-refund tracking.

## Local setup

1. Create a PostgreSQL database and set `DATABASE_URL`.
2. Install dependencies and generate the Prisma client.
3. Apply committed migrations:

```sh
npm install
npm run prisma:generate
npm run prisma:migrate:deploy
```

For schema development, use `npm run prisma:migrate:dev` to create a new migration.
Review and commit every generated migration with the matching schema change.
Never use `prisma db push` against production.

CI starts a disposable PostgreSQL 16 service and runs `prisma migrate deploy`
against it before backend typecheck/build. This validates that committed migrations
apply cleanly from an empty database. Production still requires a separately managed
backup, restore rehearsal, and migration rollout procedure.
