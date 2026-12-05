# HATUENDI Platform Architecture

**Status:** Approved foundation specification  
**Repository:** `bonyi7075-cpu/HATUENDI`  
**Frontend strategy:** Preserve the existing React application at the repository root.

## Product decisions

- Event publishing is restricted to authorised HATUENDI administrators.
- HATUENDI earns a configurable **10% commission per successful ticket sale** at launch.
- Ticket currencies are KES and USD. A ticket and its order use one explicit currency; currencies are never silently combined or converted.
- M-Pesa is processed in KES through Safaricom Daraja.
- Card payments support KES and USD through a provider adapter. Flutterwave is the recommended initial candidate, subject to merchant onboarding, currency/settlement confirmation, commercial review and sandbox testing.
- Tickets use unique, non-guessable QR credentials. Door verification is online and server-authoritative.
- Production hosting is cloud-based. AWS is the recommended production target, subject to budget and regional latency validation.

## Architecture

Use a **modular monolith** first. This keeps deployment and operations manageable while enforcing clear module boundaries. Do not introduce microservices until independent scaling or team ownership justifies them.

### Web application

Preserve the current React 19, TypeScript, Vite and Tailwind CSS frontend. Extend it with route-level areas for:

- Public discovery: events, nightlife, venues, artists, promotions and editorial content.
- Customer account: profile, orders, tickets and receipts.
- Admin workspace: event publishing, ticket inventory, customers, payments, commissions, promotions, reports, staff and audit history.
- Door staff: event-scoped QR scanning and online check-in.

The existing visual components and asset pipeline should remain in place. Move hardcoded operational event data to the API incrementally; retain brand constants and presentation defaults in the frontend.

### Backend

- Node.js and NestJS.
- Versioned REST API under `/api/v1`.
- PostgreSQL as the transactional system of record.
- Prisma as the database access layer.
- OpenAPI/Swagger contract for API documentation.
- Server-managed secure sessions for browser authentication.
- Role- and permission-based authorisation enforced in backend guards and services.

### Backend modules

1. Identity: users, sessions, roles, permissions and account lifecycle.
2. Events: drafts, publishing, scheduling, venues, artists and media.
3. Ticketing: ticket types, pricing, inventory, reservations and issuance.
4. Orders: checkout, order items, expiry and customer order history.
5. Payments: provider adapters, payment attempts, verified webhooks and refunds.
6. Commissions: immutable sale-time rate snapshots and financial ledger entries.
7. Check-in: QR credential validation, event scope and atomic duplicate prevention.
8. Notifications: transactional email/SMS and delivery records.
9. Marketing: promotions, sponsors and featured placements.
10. Reporting: sales, attendance, payment reconciliation and exports.
11. Audit: security-sensitive and financial activity history.

## Roles and publishing policy

Initial roles:

- **SUPER_ADMIN:** platform-wide configuration and access.
- **ADMIN:** create, edit, review and publish HATUENDI events and manage platform content.
- **FINANCE:** payment reconciliation, commission reports and authorised refunds.
- **EVENT_OPERATIONS:** operational access to assigned events.
- **DOOR_STAFF:** scan and verify tickets for explicitly assigned events.
- **CUSTOMER:** manage own profile, orders and tickets.

Only SUPER_ADMIN and explicitly permissioned ADMIN accounts may publish events. There is no self-service organiser publishing role in the initial release. All access is checked server-side; hiding a button is not authorisation.

## Money, currency and commission rules

- Store money as integer minor units (for example, KES cents and USD cents), never floating-point values.
- Store ISO currency code on ticket price, order, payment, refund and ledger records.
- A single order contains items in one currency. Mixed-currency carts are rejected.
- Do not apply an implicit FX rate. If conversion is introduced later, persist the quoted rate, source, timestamp and customer consent.
- Default commission rate is 10%, represented as a decimal rate (0.10) and configurable by an authorised administrator.
- Snapshot the applied rate and calculated commission on each sale/ledger entry. Later configuration changes must not mutate historical sales.
- Define whether gateway fees, taxes, discounts and refunds are deducted before or after commission in the finance policy before production launch.
- Payment status is changed only after server-side provider verification, never from a browser redirect alone.

## Payment integration design

Use a common provider contract with separate implementations for Daraja and the selected card gateway. Persist provider references and raw callback metadata safely, with secrets and sensitive card data excluded.

Payment lifecycle:
1. Create a pending order and time-limited inventory reservation in a database transaction.
2. Initiate provider checkout using server-calculated amount and currency.
3. Receive provider callback/webhook over HTTPS.
4. Verify authenticity/signature and, where supported, query the provider for final status.
5. Process callbacks idempotently using a unique provider event/reference constraint.
6. In one transaction, mark payment successful, convert reserved inventory, create individual tickets and commission ledger entries.
7. Issue customer receipts and ticket delivery notifications.

Never store PAN, CVV or other raw card credentials. Use hosted/tokenised checkout and provider PCI controls. Refunds and reversals must be explicit ledger events; do not delete financial history.

## Ticket and check-in security

- Generate at least 128 bits of cryptographically secure randomness for each ticket credential.
- Store a hash of the QR token where practical; QR payloads must not expose customer PII or payment details.
- Verify token, ticket status, event, payment status, event window and staff assignment on the server.
- Perform check-in as an atomic conditional update so simultaneous scans cannot admit the same ticket twice.
- Return clear outcomes: valid/accepted, already used, invalid, refunded/cancelled, wrong event, or not yet valid.
- Online verification is the initial operating model; offline admission is explicitly out of scope.

## Data model domains

Initial entities include User, Role, Permission, Session, Event, Venue, Artist, EventArtist, TicketType, InventoryReservation, Order, OrderItem, Payment, PaymentAttempt, Refund, Ticket, CheckIn, CommissionLedgerEntry, Promotion, Sponsor, MediaAsset, Notification and AuditLog.

Use database constraints for unique email/session identifiers, provider references, ticket credentials and one successful check-in per ticket. Use transactions for inventory and payment-to-ticket issuance.

## Cloud deployment target

Recommended production baseline:

- AWS ECS on Fargate for containerised API workloads.
- Amazon RDS for PostgreSQL with automated backups and private networking.
- Amazon S3 for event artwork and ticket-related media; CloudFront for public delivery.
- AWS Secrets Manager or Parameter Store for credentials.
- CloudWatch for logs, metrics and alarms.
- A managed frontend/CDN deployment for the existing Vite build.
- Separate development, staging and production environments; no production secrets in Git.

Evaluate AWS Africa (Cape Town) against another suitable region using measured latency from Kenya, service availability, total cost and data-residency requirements before selecting the production region. AWS documents RDS and Fargate availability in Cape Town; that does not by itself establish that it is the lowest-latency or lowest-cost option.

## Non-functional requirements

- TLS everywhere; secure, HTTP-only, SameSite cookies and CSRF protection for browser sessions.
- Password hashing with Argon2id or an equivalent modern password hash.
- Rate limiting and abuse controls on authentication, checkout and QR verification.
- Strict input validation, output encoding and least-privilege database credentials.
- Idempotent payment callbacks and inventory operations.
- Backups with tested restore procedures.
- Structured logs with correlation IDs; never log credentials, full payment details or QR secrets.
- Audit trails for publishing, refunds, commission changes, permission changes and check-ins.
- Accessibility, responsive design and reduced-motion support retained from the current frontend.

## Delivery boundaries

The first milestone establishes repository documentation, a separately deployable API skeleton and a health endpoint. Database migrations, real authentication, payments, event workflows and QR issuance are subsequent milestones; the skeleton must not be represented as production-ready ticketing.
