# HATUENDI Security and Privacy Baseline

## Identity and access

- Passwords use Argon2id.
- Email verification is required before login.
- Access JWTs are short-lived (15 minutes).
- Password reset uses a one-hour, single-use token stored only as a SHA-256 hash; successful reset revokes all active sessions.
- Refresh tokens are opaque, one-use, rotated and stored as SHA-256 hashes in the database.
- Browser sessions use HttpOnly, SameSite=Lax refresh cookies; Secure is enabled outside development/test. Refresh and logout endpoints validate the request Origin.
- Platform administration is deny-by-default and uses the server-side `HATUENDI_ADMIN_USER_IDS` allowlist.
- Organisation access requires an active membership. Finance, event management and gate scanning have distinct role checks.
- Organiser verification and account email verification are separate states.

## Payments and ticket integrity

- Clients never supply authoritative prices, commission or payment status.
- Ticket inventory is reserved with conditional database updates to prevent overselling.
- Provider callbacks are notifications only. HATUENDI performs a server-to-server transaction-status lookup and validates merchant reference, amount and currency before issuing tickets.
- Payment processing is idempotent.
- Ticket QR payloads are HMAC-signed; the signing secret is server-side only.
- Gate redemption is an atomic state transition from VALID to USED.
- Payment reversals invalidate issued tickets and create ledger reversal records.
- All monetary values are integer minor units; do not use floating-point arithmetic for ledger calculations.

## Sensitive organiser documents

The organisation-verification flow uses presigned uploads to a private S3-compatible bucket and exposes signed reviewer links only after the included ClamAV worker (apps/scanner) marks every file CLEAN. The worker must be separately deployed, monitored and kept current before approving real documents. Before accepting identity or business documents:
- Use a private object-storage bucket with public access blocked.
- Enforce MIME/type, size and extension allowlists; inspect actual file signatures.
- Malware-scan uploads and quarantine failures.
- Encrypt at rest and in transit.
- Issue short-lived, authorised signed download links.
- Record access events and apply least privilege.
- Define retention, deletion, legal hold and breach response procedures.
- Do not put document bytes, public links, national ID numbers or sensitive data into application logs.

## Application hardening required before public launch

- Add distributed rate limiting for registration, login, verification, checkout, refunds and public endpoints.
- Add password reset and account recovery with one-time hashed tokens.
- Conduct a third-party penetration test and dependency/security review.
- Add CSP and a reviewed security-header policy.
- Configure request size limits and safe structured logging with PII redaction.
- Add abuse, bot and payment-fraud controls.
- Add idempotency keys for client checkout retries and provider API retry policy.
- Add alerting for auth abuse, callback failures, oversell attempts and ledger imbalance.
- Add incident response, breach notification and access-review procedures.

## Privacy principles

- Collect only data required for account, payment, ticket, event safety and legal obligations.
- Publish a privacy notice, terms, refund policy and cookie notice before launch.
- Define data-controller/processor roles with organisers and payment providers.
- Set retention periods for accounts, payment evidence, audit logs and verification documents.
- Provide processes for access, correction and eligible deletion requests.
- Complete a data protection impact assessment for sensitive document, attendance and event-safety workflows.
- Do not introduce facial recognition, biometrics or sensitive profiling without a separate lawful basis and impact assessment.

## QR and offline scanning

The current online scanner validates signed QR payloads against the central database. It does not implement offline scanning. Offline mode must not be improvised by trusting screenshots or local device state. It requires event-scoped encrypted ticket manifests, scanner assignment/partitioning, expiry policy, local replay prevention and conflict reconciliation after sync.

## Audit and financial controls

- Organisation, event, payment, refund, settlement and ticket-scan actions are auditable.
- Ledger journal entries must balance (total debits equal total credits per currency).
- Provider settlement statements and bank payout evidence must reconcile before an organiser batch is marked paid.
- Separate duties between refund request, approval and payout.
- Admin access must be reviewed and revoked promptly when operators leave.
