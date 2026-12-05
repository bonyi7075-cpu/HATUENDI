# Ticket QR and entry validation

Tickets are issued only inside the verified-payment database transaction. The database stores
a SHA-256 hash of each QR token, not the bearer token. The token is reproducible from the
ticket ID using HMAC-SHA256 and the server-only QR_SIGNING_SECRET.

Customers retrieve their tickets from GET /api/v1/tickets/me. Staff roles can submit a
scanned token to POST /api/v1/tickets/check-in. The database transition from VALID to USED
and check-in record creation occur in one transaction, preventing duplicate entry.

Use a strong random secret of at least 32 characters. Rotating it invalidates existing QR
codes, so maintain a planned key-versioning migration before rotating it in production.
The current endpoint requires an online API connection; offline scanning is not supported.
