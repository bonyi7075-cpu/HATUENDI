# HATUENDI API

NestJS API foundation for the HATUENDI live-entertainment platform.

## Requirements
- Node.js 22 or newer
- npm

## Local setup
    cd apps/api
    cp .env.example .env
    npm install
    npm run start:dev

The initial process health endpoint is available at http://localhost:4000/api/v1/health.

This endpoint reports API process health only. It does not yet assert database, cache or payment-provider readiness; those checks will be added when the corresponding infrastructure modules are introduced.

## Checks
    npm run typecheck
    npm test
    npm run build

## Configuration
| Variable | Purpose | Default |
|---|---|---|
| NODE_ENV | Runtime environment | development |
| PORT | HTTP listen port | 4000 |
| CORS_ORIGINS | Comma-separated allowed browser origins | http://localhost:3000 |

Never commit .env files, API keys, provider credentials or production secrets.
