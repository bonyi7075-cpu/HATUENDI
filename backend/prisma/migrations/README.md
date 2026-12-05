# Database migration policy

Prisma schema changes must ship with a reviewed SQL migration. Production deployments
must run `npm run prisma:migrate:deploy`; never run `prisma db push` against production.

For the initial database, generate SQL from the reviewed schema with:

```sh
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/20261205000000_initial/migration.sql
```

Review the SQL, commit it with this directory, and validate it against a disposable
PostgreSQL database before deploying. The schema is the source of truth; do not hand-edit
the generated SQL without reconciling the Prisma schema.

This repository does not yet contain the generated initial SQL migration. Do not deploy
the API to a persistent environment until that migration is generated, committed, and
tested.
