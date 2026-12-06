CREATE TYPE "LedgerAccount" AS ENUM ('PSP_CLEARING', 'ORGANISER_PAYABLE', 'PLATFORM_COMMISSION_REVENUE', 'CUSTOMER_REFUND_PAYABLE');
CREATE TYPE "LedgerSide" AS ENUM ('DEBIT', 'CREDIT');
CREATE TABLE "ledger_transactions" (
 "id" VARCHAR(30) NOT NULL, "reference" VARCHAR(100) NOT NULL, "paymentId" VARCHAR(30),
 "orderId" VARCHAR(30) NOT NULL, "currency" "EventCurrency" NOT NULL, "amountMinor" INTEGER NOT NULL,
 "description" VARCHAR(300) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "ledger_transactions_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "ledger_transactions_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "ledger_transactions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ledger_transactions_reference_key" ON "ledger_transactions"("reference");
CREATE UNIQUE INDEX "ledger_transactions_paymentId_key" ON "ledger_transactions"("paymentId");
CREATE INDEX "ledger_transactions_orderId_createdAt_idx" ON "ledger_transactions"("orderId","createdAt");
CREATE TABLE "ledger_entries" (
 "id" VARCHAR(30) NOT NULL, "transactionId" VARCHAR(30) NOT NULL, "account" "LedgerAccount" NOT NULL,
 "side" "LedgerSide" NOT NULL, "amountMinor" INTEGER NOT NULL, "currency" "EventCurrency" NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "ledger_entries_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "ledger_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "ledger_entries_account_currency_createdAt_idx" ON "ledger_entries"("account","currency","createdAt");
