-- Ensure an order can have only one active Flutterwave checkout session.
-- Failed sessions may be retried; successful or refund-required payments are terminal.
CREATE UNIQUE INDEX "payments_one_initiated_per_order"
ON "payments" ("orderId")
WHERE "status" = 'INITIATED';
