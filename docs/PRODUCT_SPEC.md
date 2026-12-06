# HATUENDI Product Specification

**Status:** Initial product baseline  
**Market entry:** Nairobi, Kenya  
**Expansion:** Kenya, then selected African markets  
**Product thesis:** HATUENDI is trusted infrastructure for discovering, organising, paying for, managing and experiencing live events. It is not only a ticket marketplace.

## 1. Product principles

1. Trust before growth: organisers and events are verified before publication.
2. Safety is operational: software supports qualified people and approved plans; it does not replace professional safety responsibility.
3. Money is auditable: every collection, fee, refund and settlement is traceable.
4. Ticket validity is authoritative: the server-side ticket state is the source of truth whenever connectivity is available.
5. Admin-controlled publishing: organisers submit events; only authorised HATUENDI administrators publish them.
6. Mobile-first and resilient: customer and gate workflows must work well on common mobile devices and variable connectivity.
7. Modular delivery: launch a reliable ticketing product first, then add operations and ecosystem capabilities.

## 2. User roles

- **Customer:** discovers events, purchases tickets, manages eligible transfers, receives event updates and requests support/refunds.
- **Organiser:** maintains organisation profile, submits events, configures ticket types, views sales and requests settlements.
- **Gate staff:** accesses assigned events and scanning zones, validates tickets and records entry.
- **Event operations lead:** manages run-of-show, staffing, readiness tasks and incident escalation.
- **Safety lead:** reviews risk documentation and manages safety workflows within their professional remit.
- **Artist/agency:** maintains a profile and handles booking enquiries and agreed documentation.
- **Venue/supplier:** maintains service and venue information and responds to event requirements.
- **HATUENDI administrator:** verifies organisers, reviews event submissions, manages platform settings and authorises publication.
- **Finance/support administrator:** handles reconciliations, settlement review, disputes and customer support under least-privilege permissions.

## 3. Product surfaces

### Customer experience
- Event discovery, search and filters.
- Event detail pages with venue, schedule, accessibility and organiser information.
- Ticket selection and transparent checkout.
- Payment status and ticket wallet.
- Event updates, support and refund requests.
- Reviews after completed events.

### Organiser portal
- Organisation onboarding and verification.
- Event draft creation and submission.
- Ticket categories, inventory and sales windows.
- Sales, attendance and settlement reporting.
- Cancellation and refund requests.
- Staff and event-document management.

### Gate application
- Staff authentication and event assignment.
- QR scanning and authoritative validation.
- Clear accepted/rejected/duplicate/unknown states.
- Device registration and scan audit.
- Offline mode only with explicit event-level configuration, encrypted ticket manifests, assigned scanner partitions or local validation coordination, and visible reconciliation status.

### HATUENDI Command
- Event readiness checklist.
- Approved capacity and zone definitions.
- Sales and attendance overview.
- Incident intake, severity, owner and escalation.
- Operational timeline and run-of-show.
- Status visibility for authorised event leads.

### Artist, venue and supplier network
- Verified profiles.
- Enquiry and booking workflows.
- Contract and rider document records.
- Supplier capabilities and event assignments.
- No public claim of confirmed booking without organiser/artist confirmation.

### Administration
- User, role and organisation verification.
- Event review queue and publication controls.
- Payment and ledger reconciliation.
- Refund and dispute workflows.
- Incident oversight and audit log.
- Platform configuration and reporting.

## 4. Core business workflows

### Organiser and event publishing
1. User creates an account and organisation.
2. Organiser submits verification information.
3. HATUENDI reviews and records verification outcome.
4. Verified organiser creates an event draft.
5. Event submission includes venue authorisation, artist/line-up evidence, ticket inventory, refund terms and event-specific readiness documents.
6. Administrator reviews required evidence and approves or rejects with reasons.
7. Only approved events can be published and sold.

### Ticket purchase
1. Customer selects an active ticket type.
2. System creates a time-limited inventory reservation.
3. Customer initiates payment through an approved payment service provider.
4. Server verifies provider callback/webhook signature and transaction status.
5. Idempotent payment processing records the transaction and ledger entries.
6. Ticket is issued only after verified successful payment.
7. Customer receives ticket and receipt.
8. Expired or failed reservations release inventory safely.

### Gate redemption
1. Staff signs in and selects an assigned event/zone.
2. Scanner reads a signed ticket credential.
3. Online validation checks event, ticket, status, time window and prior redemption.
4. A database transaction atomically changes valid ticket status to redeemed and records the scan.
5. Duplicate or invalid tickets are rejected with an actionable reason.
6. Offline validation is restricted by event configuration and reconciled with conflict reporting after sync.

### Cancellation and refund
1. Authorised organiser submits cancellation or change request.
2. HATUENDI reviews contractual and operational requirements.
3. Customers are notified through recorded channels.
4. Refund eligibility and source payment are identified.
5. Refund is processed through the original payment provider where supported.
6. Ledger and ticket states are updated and reconciled.

## 5. MVP scope (release 1)

**Included**
- Authentication and role-based access.
- Organiser registration and admin verification.
- Event drafts, review queue and admin-only publication.
- Venues and ticket types.
- Inventory reservation with expiry.
- Payment-provider adapter and sandbox integration.
- Verified payment webhooks and idempotency.
- Ticket issuance and customer ticket wallet.
- QR generation and online gate validation.
- Sales dashboard and basic reconciliation records.
- Refund/cancellation request workflow.
- Audit events and operational monitoring.

**Excluded from MVP**
- Full artist booking marketplace.
- Automated sponsorship marketplace.
- AI-based crowd prediction.
- Facial recognition or biometric entry.
- Unsupervised automated safety decisions.
- Multi-country tax and settlement automation.
- Complex dynamic pricing.

## 6. Commercial baseline

- Initial market: Nairobi.
- Initial currency: KES; USD support is added only where payment provider, tax, settlement and accounting requirements are verified.
- Platform commission baseline: 10% of eligible ticket face value, excluding separately disclosed taxes and fees, subject to organiser agreement and applicable law.
- Payment processing fees, refunds, taxes and settlement timing are separately recorded and disclosed.
- HATUENDI does not represent itself as a bank, wallet provider or payment service provider. Customer funds and organiser payouts must flow through appropriately authorised providers and approved merchant arrangements.

## 7. Success measures

- 100% of published events have an authorised admin approval record.
- No ticket is issued without verified payment.
- No ticket can be successfully redeemed twice by the authoritative online validator.
- 100% of payment and refund movements reconcile to provider references and ledger entries.
- Gate scan latency, payment success, refund cycle time, event readiness and support response are measured.
- Safety indicators are reported as process/compliance measures, not as claims that software guarantees a safe event.

## 8. Release gates

A release is not production-ready until its acceptance tests, security review, backup/restore test, monitoring, incident response plan, privacy review and operational support procedures pass.
