# Local development with Docker

Requirements: Docker Engine and Docker Compose plugin.

1. Copy `frontend.env.example` to your local environment file if you want to override the public API URL.
2. Configure real provider sandbox credentials only in an untracked backend `.env`; leave payment providers disabled until you have sandbox accounts.
3. Start the stack:

```sh
docker compose up --build
```

- Web app: http://localhost:3000
- API health: http://localhost:4000/api/v1/health
- PostgreSQL: localhost:5432

Compose starts PostgreSQL, applies committed Prisma migrations, then starts the API and static frontend. The database volume persists between restarts. For a clean local reset, run `docker compose down -v`; this deletes local database data.

The sample database password and QR signing secret are for local development only. Do not reuse them in staging or production. M-Pesa callbacks require a publicly reachable HTTPS URL (for example, a temporary secure tunnel) and merchant sandbox credentials. Flutterwave also requires its test secret and configured webhook URL. Do not use live merchant credentials with this local stack.
