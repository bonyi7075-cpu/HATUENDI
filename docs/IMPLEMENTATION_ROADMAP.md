# HATUENDI Implementation Roadmap

## Delivery approach

Deliver a narrow, production-quality vertical slice before expanding the product. Every milestone has demonstrable acceptance criteria. Calendar estimates are planning ranges and depend on engineering capacity, provider onboarding, legal review and pilot partners.

## Milestone 0 — Repository and product foundation

- Preserve the existing React/Vite brand website.
- Create a protected feature branch and architecture/product documentation.
- Confirm deployment ownership and environments.
- Agree API/backend repository layout.
- Select ORM and migration strategy.
- Establish CI checks and coding standards.
- Complete data protection and payment operating-model review.

**Exit criteria:** architecture accepted, CI green, staging strategy documented, no secrets in repository.

## Milestone 1 — Identity and organiser verification

- NestJS API bootstrap and health endpoint.
- PostgreSQL schema and migrations.
- User registration/sign-in and session lifecycle.
- Roles and permissions.
- Organisation onboarding and verification workflow.
- Admin review queue and audit events.

**Exit criteria:** organiser cannot publish or sell without verified organisation status; permissions tested at API level.

## Milestone 2 — Event management and publication

- Venue and venue-zone records.
- Event draft, submission, review, approval and publication lifecycle.
- Required evidence/document upload.
- Admin-only publication enforcement.
- Public event API and typed frontend integration.

**Exit criteria:** only approved events appear publicly; all state changes are audited.

## Milestone 3 — Ticketing and payment vertical slice

- Ticket categories, prices, inventory and sales windows.
- Time-limited reservations and safe inventory release.
- PSP adapter and sandbox integration.
- Signed webhook verification and idempotent payment processing.
- Double-entry ledger records.
- QR ticket issuance and customer ticket wallet.
- Receipts and notifications.

**Exit criteria:** an end-to-end sandbox purchase creates exactly one paid order and exactly the expected tickets; failed/expired payments do not issue tickets; ledger reconciles.

## Milestone 4 — Gate validation

- Staff accounts, event assignment and device registration.
- Scanner application.
- Atomic single-use online redemption.
- Duplicate/invalid status handling.
- Scan audit trail and attendance reporting.
- Offline capability design validation and controlled pilot.

**Exit criteria:** concurrency tests prove one successful online redemption; offline reconciliation limitations documented and tested.

## Milestone 5 — Pilot operations and customer protection

- Event readiness checklist.
- Capacity and zone monitoring.
- Incident intake and escalation.
- Run-of-show and staff assignments.
- Cancellation and refund workflow.
- Customer support and organiser settlement reports.

**Exit criteria:** one controlled Nairobi pilot completes full pre-event, event-day and post-event workflows with reconciled payments and documented incident handling.

## Milestone 6 — Ecosystem expansion

- Artist and agency profiles.
- Booking enquiry and contract records.
- Venue and supplier marketplace.
- Sponsorship inventory and partner reporting.
- Organiser subscription tiers.
- Advanced analytics.

**Exit criteria:** adoption and revenue evidence supports expansion of each marketplace feature.

## Milestone 7 — Kenya and Africa readiness

- City/country configuration.
- Local currency and payment provider adapters.
- Tax and invoicing configuration per jurisdiction.
- Data residency and cross-border transfer review.
- Local support and partner operations.
- Load, disaster recovery and security testing.

**Exit criteria:** market-specific legal, financial, payment and operational sign-offs before entering each country.

## Initial engineering backlog (priority order)

1. API project scaffold, configuration validation and health endpoint.
2. PostgreSQL connection and migration framework.
3. User, organisation, membership and role schema.
4. Authentication and permission guards.
5. Organiser verification workflow.
6. Event and venue schema.
7. Admin event review and publication endpoints.
8. Public event listing endpoint.
9. Ticket type and inventory schema.
10. Reservation transaction and expiry job.
11. Payment provider interface and sandbox adapter.
12. Webhook signature validation and idempotency.
13. Ledger and reconciliation.
14. Ticket credential and online redemption.
15. Customer and organiser frontend integration.

## Definition of done

A feature is done only when:
- Requirements and permission boundaries are documented.
- Input validation and safe error handling exist.
- Unit and integration tests pass.
- Audit and observability requirements are met.
- Security and privacy implications are reviewed.
- API documentation is updated.
- Staging deployment and acceptance test pass.
