# HATUENDI Technical Architecture

**Status:** Proposed target architecture  
**Current repository:** React 19 + TypeScript + Vite frontend  
**Architecture decision:** Preserve the existing site and evolve toward a modular monolith with a separately deployable API.

## 1. Current-state observation

The inspected repository currently contains a React 19, TypeScript and Vite marketing/event website with Tailwind CSS, Motion animations, brand assets and event/ticket display configuration. The inspected root does not currently show a production backend, database schema or payment service. Existing frontend work and brand identity must be preserved.

## 2. Target architecture

Start with a modular monolith. Avoid premature microservices. Keep clear module boundaries and extract services only when scale, team ownership or reliability requirements justify it.

### Applications
- Existing public web experience: retain React/Vite initially; connect to the API through a typed client.
- Organiser/admin web application: can share frontend infrastructure while enforcing server-side role checks.
- Customer mobile application: introduce React Native after API contracts and core customer flows stabilise.
- Gate application: mobile-first scanner with device registration, event assignment and controlled offline capability.
- API: NestJS + TypeScript, REST endpoints documented with OpenAPI.

### Backend modules
1. Identity and access: users, sessions, roles, permissions, MFA.
2. Organisations: organiser onboarding, verification and status.
3. Events: event lifecycle, moderation and publication.
4. Venues: venue records, zones, approved capacity and facilities.
5. Ticketing: ticket types, inventory, reservations, ticket issuance, transfers and redemption.
6. Payments: PSP adapters, payment intents, webhook verification and idempotency.
7. Ledger: double-entry accounting entries, fees, refunds and settlement obligations.
8. Gate: devices, staff assignments, scan events and reconciliation.
9. Operations and safety: readiness checklists, run-of-show, incidents and escalation.
10. Communications: email, SMS and push notifications.
11. Support: complaints, disputes and refund requests.
12. Reporting: operational and financial read models.
13. Audit: immutable append-only business audit events.

## 3. Proposed stack

| Concern | Initial choice |
|---|---|
| Public website | Existing React 19 + Vite + TypeScript |
| Organiser/admin web | React + TypeScript |
| API | NestJS + TypeScript |
| API contract | REST + OpenAPI |
| Database | PostgreSQL |
| ORM/migrations | Prisma or TypeORM, decide after dependency and team review |
| Cache/short-lived coordination | Redis |
| Background work | Queue abstraction; BullMQ/Redis initially |
| File/document storage | S3-compatible object storage |
| Authentication | Secure server-managed sessions or short-lived access tokens with rotation; MFA for privileged roles |
| Payments | Provider adapter interface; sandbox first |
| Observability | Structured logs, metrics, traces and error monitoring |
| Deployment | Containerised API and managed PostgreSQL; existing frontend deployment can remain while API is introduced |
| CI | Typecheck, unit tests, integration tests, build and dependency/security checks |

## 4. High-level component view

```mermaid
flowchart TB
  C[Customer web/mobile] --> EDGE[HTTPS edge / WAF]
  O[Organiser portal] --> EDGE
  A[Admin portal] --> EDGE
  G[Gate scanner] --> EDGE
  EDGE --> API[NestJS modular API]
  API --> IAM[Identity & access]
  API --> EVT[Events & venues]
  API --> TKT[Ticketing & inventory]
  API --> PAY[Payments & ledger]
  API --> OPS[Operations & safety]
  API --> SUP[Support & communications]
  API --> DB[(PostgreSQL)]
  API --> CACHE[(Redis)]
  API --> FILES[(Object storage)]
  PAY --> PSP[Authorised payment provider]
  API --> QUEUE[Background jobs]
  QUEUE --> MSG[Email / SMS / push]
```

## 5. Data model boundaries

Core records and relationships:

- User 1..N Membership; Membership joins User to Organisation with a role.
- Organisation 1..N Event.
- Venue 1..N VenueZone; Event references Venue and approved capacity/zone plan.
- Event 1..N TicketType.
- TicketType 1..N InventoryReservation and Ticket.
- Customer 1..N Order; Order 1..N PaymentAttempt and Ticket.
- PaymentAttempt 1..N ProviderWebhookEvent (idempotent provider event processing).
- LedgerTransaction 1..N LedgerEntry; each transaction balances debits and credits.
- Ticket 0..1 Redemption; Redemption 1..N ScanAttempt audit records as appropriate.
- Event 1..N ReadinessTask and Incident.
- Every privileged state change references an AuditEvent.

All primary records use stable IDs, created/updated timestamps and explicit lifecycle status. Money is stored as integer minor units with ISO currency codes; never use floating-point arithmetic for financial amounts.

## 6. Critical invariants

### Event lifecycle
Draft -> Submitted -> UnderReview -> Approved -> Published -> OnSale -> InProgress -> Completed. Cancellation and rejection are explicit terminal/exception paths. Publication is an admin-only server-side permission.

### Inventory
- Inventory cannot be oversold.
- Reservations expire.
- Reservation and ticket issuance use database transactions/locking or atomic conditional updates.
- Payment webhooks are idempotent.
- A successful provider payment cannot issue multiple tickets for the same order.

### Ticket redemption
- Ticket credential is unguessable and signed.
- QR code contains an opaque credential, not personal information.
- Online redemption is atomic and single-use.
- Scan attempts are audited.
- Offline mode is opt-in per event and requires partitioned assignments or local coordination; independent disconnected scanners cannot guarantee global duplicate prevention.

### Payments and ledger
- Verify webhook signature and provider transaction status server-side.
- Enforce unique provider event/transaction IDs.
- Use a double-entry ledger.
- Never edit balances directly.
- Refunds reference original transactions and are idempotent.
- Settlement rules and fund custody are agreed with appropriately authorised providers.

### Security and privacy
- Least-privilege role-based access control.
- MFA for privileged roles.
- Rate limits and abuse protection.
- TLS in transit and encryption at rest.
- Secrets managed outside source control.
- Sensitive personal data minimised and access logged.
- Data retention, deletion, consent and cross-border transfer rules reviewed under applicable Kenyan data protection law.
- No facial recognition/biometrics in MVP.

## 7. API conventions

- Prefix: /api/v1.
- JSON request/response schemas.
- OpenAPI generated from source.
- Cursor pagination for large lists.
- Consistent error envelope with machine-readable code and request ID.
- Idempotency-Key required for payment initiation and other retryable money-moving commands.
- Webhook endpoints verify signatures and persist delivery IDs before acknowledging.
- Authorization is enforced in the API, never only in the frontend.

## 8. Environment strategy

- Local development: Docker Compose for PostgreSQL and Redis.
- CI: isolated ephemeral database and test payment provider.
- Staging: production-like configuration with sandbox payments and synthetic data.
- Production: managed database, encrypted backups, monitoring, alerting and documented recovery objectives.
- Secrets must never be committed. The existing .env.example contains placeholder AI Studio variables; keep real credentials in deployment secrets.

## 9. Architecture decision records

- ADR-001: Modular monolith before microservices.
- ADR-002: Preserve current React/Vite public site during backend introduction.
- ADR-003: Admin-only event publication.
- ADR-004: Double-entry ledger for money movement.
- ADR-005: Online authoritative ticket redemption; restricted, explicitly reconciled offline mode.
- ADR-006: Payment provider abstraction; no unlicensed custody of customer funds.
