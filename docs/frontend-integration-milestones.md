# HATUENDI frontend/backend integration milestones

This document records the backend contracts verified while building the premium Africa-first frontend. The frontend must not simulate a successful operation when the API does not expose it.

## Current frontend milestone

The premium dark design system, responsive public navigation, public event discovery, customer ticketing surface, organiser reporting workspace and administrator publishing action are being introduced in the frontend redesign pull request.

Existing customer flows remain in `TicketStore`: registration, email verification, login, event/ticket-category discovery, reservation, hosted Flutterwave checkout, order lookup and order history. The wallet label is a product surface over this existing order/ticket history; it is not a stored-value wallet.

## Verified API contracts

All paths below are relative to the configured `VITE_API_BASE_URL` (normally the API's `/api/v1` base).

| Capability | Endpoint | Access |
|---|---|---|
| Customer/organiser/admin sign-in | `POST /auth/login` | Public |
| Published event discovery | `GET /events/upcoming` | Public |
| Customer ticket categories | `GET /events/:eventId/ticket-categories` | Public; published events only |
| Customer order history | `GET /ticket-orders` | JWT |
| Customer order details | `GET /ticket-orders/:reference` | JWT; owner only |
| Organisations for current user | `GET /organisations/mine` | JWT |
| Organisation reporting | `GET /organisations/:organisationId/dashboard` | JWT + active membership |
| Organiser event list | `GET /events/organisations/:organisationId/mine` | JWT + event-manager membership |
| Create organiser event | `POST /events/organisations/:organisationId` | JWT + event-manager membership; organisation must be verified |
| Submit event for review | `POST /events/:eventId/submit` | JWT + event-manager membership |
| Create ticket category | `POST /events/:eventId/ticket-categories` | JWT + event-manager membership; event must be draft or approved |
| Admin moderation queue | `GET /admin/events/pending` | JWT + platform-admin guard |
| Admin review decision | `POST /admin/events/:eventId/review` | JWT + platform-admin guard |
| Admin publish approved event | `POST /admin/events/:eventId/publish` | JWT + platform-admin guard |

The organiser dashboard response includes organisation/membership data, event counts, per-currency gross/commission/net totals, event-level ticket sales and inventory. It does not expose settlement execution or payout history.

The admin moderation queue returns pending/approved event records with organisation and submitter details. Review accepts `{ "decision": "APPROVED" | "REJECTED", "notes"?: string }`. Publishing is a separate action and only approved events can be published.

## Coordinated implementation sequence

### Milestone A — Public experience and existing commerce
- Premium brand system, responsive discovery and event presentation.
- Preserve the current registration, verification, login, reservation and hosted payment redirects.
- Present customer order history and issued ticket records as HATUENDI Wallet.
- Do not imply a cash balance or stored-value wallet.

### Milestone B — Organiser operations
- Build event creation using the verified `CreateEventDto` fields: title, description, category, venue, address, city, country, start/end, timezone and currency.
- List owned events and expose draft/rejected submission to review.
- Add ticket-category setup using the verified ticket-category DTO.
- Keep organisation verification as a prerequisite enforced by the API.
- Surface dashboard reporting from the existing organisation dashboard endpoint.

### Milestone C — Platform administrator command centre
- Load the real moderation queue from `GET /admin/events/pending`.
- Support approve/reject with optional review notes.
- Publish approved events through the separate publish endpoint.
- Keep platform-admin authorization exclusively server-side; hiding controls in the browser is not authorization.
- Do not show global revenue/health metrics until a corresponding admin analytics API exists.

### Milestone D — Wallet, digital pass and gate operations
- Extend the existing wallet from order history to a richer digital pass only after confirming the QR payload contract and ticket verification response.
- Backend ticket records currently expose ticket code/status in order history; this alone is not sufficient to invent a QR payload or gate scan request.
- Confirm the exact gate controller routes, staff membership model, duplicate-scan response and audit fields before building the scanner workflow.
- Offline admission requires a server-supported device registration, signed/limited offline data and reconciliation contract. Do not claim offline support before that exists.

### Milestone E — Insider and platform-wide insights
- Insider needs a backend subscription/preferences endpoint, consent and unsubscribe semantics, and delivery provider integration.
- Global platform insights need an administrator analytics endpoint with documented aggregation and access controls.
- Until those exist, show clearly labelled planned modules rather than fake subscriptions or metrics.

## Security and product rules

- Keep access tokens in memory unless the authentication design explicitly adopts secure refresh cookies or another reviewed persistence strategy.
- Never put admin allowlists, user IDs or authorization secrets in client code.
- Treat API responses as authoritative for event status, inventory, payment confirmation, refunds, commission and gate admission.
- Do not render a ticket as paid/issued based only on a browser redirect; retain server-side payment verification.
- All amounts must preserve the API's currency/minor-unit conventions and display KES and USD separately.
