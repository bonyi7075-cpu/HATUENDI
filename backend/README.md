# HATUENDI API

Standalone NestJS API for the HATUENDI platform. The existing React/Vite application remains at the repository root.

## Requirements

- Node.js 20.11 or newer
- npm
- PostgreSQL will be required when the persistence milestone is implemented.

## Local development

From the repository root:

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

The API listens on port 4000 by default. Health check:

```text
GET http://localhost:4000/api/v1/health
```

Expected response shape:

```json
{
  "status": "ok",
  "timestamp": "2026-01-01T00:00:00.000Z",
  "uptimeSeconds": 1
}
```

The timestamp and uptime are generated at runtime.

## Scripts

- `npm run start:dev` — watch mode
- `npm run build` — compile to `dist/`
- `npm run start:prod` — run compiled service
- `npm run typecheck` — TypeScript validation

## Scope note

This is the service foundation only. Database integration, authentication, admin permissions, event management, payment processing and QR verification are not implemented in this milestone. Do not expose it as a production ticketing API until those controls are complete.
