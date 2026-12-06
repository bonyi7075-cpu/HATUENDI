# HATUENDI production go-live checklist

This checklist separates code readiness from external operational readiness. A checked CI build does not mean the platform is deployed or ready to process live payments.

## 1. Release and database

- [ ] Review and merge stacked pull requests in dependency order: #4, #5, #6, #7, #8, #9, #10, #11, #12, #14, #13, #15.
- [ ] Apply all Prisma migrations to a managed PostgreSQL production database.
- [ ] Configure automated backups, point-in-time recovery, restore testing and database monitoring.
- [ ] Configure API and web production environments from a secret manager.
- [ ] Configure production domain, DNS, TLS certificates, CORS allowlist and APP_BASE_URL.
- [ ] Deploy API and web from immutable release commits; verify health/readiness endpoints.
- [ ] Configure logs, metrics, error tracking, uptime alerts and incident ownership.

## 2. Payments and finance

- [ ] Complete Pesapal merchant onboarding and obtain live consumer key/secret.
- [ ] Register the production HTTPS IPN URL with Pesapal and set the returned IPN ID.
- [ ] Run successful, failed, delayed and duplicate payment/IPN tests in sandbox before enabling live mode.
- [ ] Reconcile Pesapal settlement statements against HATUENDI double-entry journals.
- [ ] Define finance approval limits, payout evidence requirements, refund policy and reconciliation ownership.
- [ ] Perform a live low-value transaction and refund with the merchant account before public launch.

## 3. Identity, email and administrator access

- [ ] Verify the production email sender domain with Resend and configure SPF, DKIM and DMARC.
- [ ] Set EMAIL_PROVIDER=resend, RESEND_API_KEY and EMAIL_FROM.
- [ ] Configure high-entropy production JWT_ACCESS_SECRET and TICKET_QR_SECRET; never reuse development values.
- [ ] Create and verify trusted platform administrator accounts; set their user IDs in HATUENDI_ADMIN_USER_IDS.
- [ ] Test account registration, email verification, login, refresh rotation, logout, password reset and suspended-account handling.
- [ ] Complete a security review for authentication, rate limiting, account recovery and session management.

## 4. Private verification documents

- [ ] Provision an S3-compatible private bucket with public access blocked, encryption at rest, versioning and lifecycle retention/deletion policies.
- [ ] Configure storage credentials and OBJECT_STORAGE_* settings in the secret manager.
- [ ] Configure bucket CORS for the exact web origin and required PUT headers.
- [ ] Deploy the ClamAV scanner worker in apps/scanner with current virus signatures and the same DOCUMENT_SCANNER_WEBHOOK_SECRET as the API.
- [ ] Monitor scanner health, retry leases and aged PENDING_SCAN submissions; alert on failures.
- [ ] Test clean, infected (EICAR only in isolated test), oversized, unsupported and abandoned uploads.
- [ ] Verify administrators can view only CLEAN documents through expiring signed URLs.

## 5. Event operations and customer experience

- [ ] Verify organiser and event approval workflows with real test organisations.
- [ ] Test ticket inventory under concurrent checkout and verify no overselling.
- [ ] Test QR wallet display and gate scanning across supported mobile devices and browsers.
- [ ] Test duplicate scans, revoked gate assignments and network loss. Offline scanning is not implemented.
- [ ] Train event staff on readiness checklists, run-of-show, zones and incident logging.
- [ ] Define event-specific emergency plans, venue capacity controls, medical/security providers and escalation contacts outside the software.
- [ ] Publish customer terms, privacy notice, refund/cancellation policy and customer support channels.
- [ ] Complete accessibility, mobile-device, load and end-to-end acceptance testing.

## 6. Launch decision

- [ ] Obtain legal, finance, security and event-operations sign-off.
- [ ] Confirm customer support staffing and incident response ownership.
- [ ] Run a controlled pilot with one verified organiser and a limited-capacity event.
- [ ] Reconcile every pilot order, scan, refund and settlement before scaling.
- [ ] Approve public launch only after all mandatory controls above are verified.

**Current status:** implementation is in draft pull requests and CI has passed for the latest feature branch. No production cloud environment, domain, live merchant account, private bucket or deployed scanner has been provisioned from this repository work.
