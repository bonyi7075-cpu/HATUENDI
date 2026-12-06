# HATUENDI Deployment Runbook

**Status:** Deployment design; no cloud environment has been provisioned by this repository work.

## Recommended deployment topology

- **Web:** Vercel static hosting for the existing React/Vite application, with production build-time variable `VITE_API_BASE_URL`.
- **API:** AWS ECS Fargate service behind an Application Load Balancer, deployed from a pinned container image.
- **Database:** Amazon RDS for PostgreSQL with automated backups, encryption at rest, private subnets and restricted security groups.
- **Private documents:** S3 private bucket with server-side encryption, object versioning, lifecycle/retention rules and short-lived signed access. Do not enable public access.
- **Secrets:** AWS Secrets Manager or Parameter Store; never GitHub source files, frontend environment variables or container images.
- **Edge protection:** HTTPS, AWS WAF/rate controls and explicit CORS origins.
- **Monitoring:** CloudWatch logs/metrics/alarms plus error tracking. Route alerts to an accountable on-call owner.

The React frontend and API should use hostnames under the same registrable domain (for example, `www.hatuendi.example` and `api.hatuendi.example`) so the browser refresh cookie's SameSite=Lax policy works as designed.

## Required API configuration

Set values in the deployment secret/configuration store:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | API listener port |
| `DATABASE_URL` | RDS PostgreSQL connection string with TLS |
| `JWT_ACCESS_SECRET` | High-entropy random signing secret |
| `APP_BASE_URL` | Public frontend origin |
| `CORS_ORIGINS` | Exact allowed frontend origins, comma-separated |
| `EMAIL_PROVIDER` | `resend` |
| `RESEND_API_KEY` | Email delivery secret |
| `EMAIL_FROM` | Verified sender identity |
| `HATUENDI_ADMIN_USER_IDS` | Explicit comma-separated trusted platform-admin user IDs |
| `PESAPAL_ENV` | `sandbox` until merchant certification |
| `PESAPAL_CONSUMER_KEY` | Pesapal credential |
| `PESAPAL_CONSUMER_SECRET` | Pesapal credential |
| `PESAPAL_IPN_ID` | IPN ID registered for the exact production callback URL |
| `PUBLIC_API_URL` | Public HTTPS API origin |
| `TICKET_QR_SECRET` | Stable high-entropy secret, minimum 32 characters |
| `OBJECT_STORAGE_ENDPOINT` | Private S3-compatible endpoint |
| `OBJECT_STORAGE_REGION` | Storage signing region |
| `OBJECT_STORAGE_BUCKET` | Private bucket name |
| `OBJECT_STORAGE_ACCESS_KEY` / `OBJECT_STORAGE_SECRET_KEY` | Storage credentials |
| `DOCUMENT_SCANNER_WEBHOOK_SECRET` | Shared secret for trusted malware-scanner callback, minimum 32 characters |

Set `VITE_API_BASE_URL` at frontend build time to the public API origin plus `/api/v1`. It is a public URL, not a secret. Never put payment credentials, signing secrets or admin allowlists in a `VITE_*` variable.

## First deployment sequence

1. Create separate development, staging and production cloud accounts/projects.
2. Create the RDS PostgreSQL instance in private subnets; enable encryption, backups and deletion protection.
3. Provision the private document bucket with public access blocked, versioning, lifecycle policies and CORS restricted to the web origin. Deploy the included ClamAV scanner worker from `apps/scanner` and verify it scans every uploaded document and calls the authenticated HATUENDI scan-result callback. Do not approve real identity documents until this worker, retries and alerts are live.
4. Build and publish a versioned API container image from a reviewed commit.
5. Configure API secrets and environment variables.
6. Run `npm run prisma:migrate:deploy` as a one-off release job before rolling out API tasks.
7. Deploy the API service and verify `/api/v1/health` and `/api/v1/health/ready`.
8. Deploy the web build with `VITE_API_BASE_URL` set.
9. Configure `CORS_ORIGINS` and `APP_BASE_URL` to exact production origins.
10. Configure Resend sender-domain verification and test verification email delivery.
11. Create trusted operator accounts, verify them, then set `HATUENDI_ADMIN_USER_IDS` through the secret/config store.
12. Configure Pesapal sandbox credentials. Register the public POST IPN URL and save its returned IPN ID.
13. Run end-to-end sandbox purchases, duplicate callback tests, expired reservation tests, refunds and gate redemption tests.
14. Only after merchant approval, finance/legal sign-off and acceptance testing, switch Pesapal to live credentials/environment.

## Release checks

- CI passes for API schema validation, client generation, type-check, unit tests and build.
- Web CI passes for TypeScript and production build.
- Database migrations are reviewed and deployed by a one-off job.
- No default credentials or secrets are present in the image or repository.
- Admin IDs are explicitly configured and access-tested.
- HTTPS and secure cookies are verified in a real browser.
- Email verification, checkout callback/IPN and ticket scanning are tested in staging.
- Database backup restore has been rehearsed.
- Monitoring and alert routing are active.
- Support, refund, incident and event-day escalation owners are named.

## Database operations

Use committed migrations only:

```bash
cd apps/api
npm run prisma:migrate:deploy
```

Do not use `prisma db push` against staging or production. Take a backup before any destructive migration. Prefer forward corrective migrations over editing an already-applied migration. Test restore into an isolated database before relying on backups.

## Payment operations

- Keep Pesapal in sandbox until the merchant account is approved and live credentials are provisioned.
- Register the exact production IPN URL as POST; the provider returns the required IPN ID.
- Monitor IPN failures, pending orders, late payments, payment reversals and refund-pending orders.
- Reconcile Pesapal transaction statements against HATUENDI payment records and ledger entries daily.
- Never mark an organiser settlement paid without bank/payout evidence and a unique payout reference.
- Payment-provider acceptance of a refund request is not proof that the customer has received the funds.

## Operational limitation

This runbook is not evidence of a deployed service. Cloud resources, domains, provider credentials, merchant onboarding, backups, alerts and production acceptance tests still require authorised human setup.
