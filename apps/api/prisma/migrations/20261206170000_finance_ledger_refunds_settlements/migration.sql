CREATE TYPE "RefundStatus" AS ENUM ('REQUESTED', 'APPROVED', 'PROCESSING', 'COMPLETED', 'REJECTED', 'FAILED');
CREATE TYPE "SettlementStatus" AS ENUM ('REQUESTED', 'APPROVED', 'PAID', 'REJECTED');
CREATE TYPE "LedgerAccountType" AS ENUM ('ASSET', 'LIABILITY', 'REVENUE', 'EXPENSE');

CREATE TABLE "refund_requests" (
  "id" VARCHAR(30) NOT NULL,
  "orderId" VARCHAR(30) NOT NULL,
  "paymentId" VARCHAR(30) NOT NULL,
  "requestedByUserId" VARCHAR(30) NOT NULL,
  "reviewedByUserId" VARCHAR(30),
  "status" "RefundStatus" NOT NULL DEFAULT 'REQUESTED',
  "amountMinor" INTEGER NOT NULL,
  "reason" VARCHAR(2000) NOT NULL,
  "reviewNotes" VARCHAR(2000),
  "providerStatus" VARCHAR(120),
  "submittedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refund_requests_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "refund_requests_orderId_key" ON "refund_requests"("orderId");
CREATE UNIQUE INDEX "refund_requests_paymentId_key" ON "refund_requests"("paymentId");
CREATE INDEX "refund_requests_status_createdAt_idx" ON "refund_requests"("status", "createdAt");

CREATE TABLE "settlement_batches" (
  "id" VARCHAR(30) NOT NULL,
  "organisationId" VARCHAR(30) NOT NULL,
  "currency" "EventCurrency" NOT NULL,
  "periodStart" TIMESTAMP(3) NOT NULL,
  "periodEnd" TIMESTAMP(3) NOT NULL,
  "grossMinor" INTEGER NOT NULL,
  "commissionMinor" INTEGER NOT NULL,
  "netPayableMinor" INTEGER NOT NULL,
  "status" "SettlementStatus" NOT NULL DEFAULT 'REQUESTED',
  "requestedByUserId" VARCHAR(30) NOT NULL,
  "reviewedByUserId" VARCHAR(30),
  "reviewNotes" VARCHAR(2000),
  "payoutReference" VARCHAR(120),
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "settlement_batches_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "settlement_batches_organisationId_status_createdAt_idx" ON "settlement_batches"("organisationId", "status", "createdAt");

CREATE TABLE "settlement_lines" (
  "id" VARCHAR(30) NOT NULL,
  "settlementId" VARCHAR(30) NOT NULL,
  "ticketOrderId" VARCHAR(30) NOT NULL,
  "grossMinor" INTEGER NOT NULL,
  "commissionMinor" INTEGER NOT NULL,
  "netMinor" INTEGER NOT NULL,
  CONSTRAINT "settlement_lines_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "settlement_lines_ticketOrderId_key" ON "settlement_lines"("ticketOrderId");
CREATE INDEX "settlement_lines_settlementId_idx" ON "settlement_lines"("settlementId");

CREATE TABLE "ledger_accounts" (
  "id" VARCHAR(30) NOT NULL,
  "accountCode" VARCHAR(40) NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "type" "LedgerAccountType" NOT NULL,
  "isSystem" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ledger_accounts_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ledger_accounts_accountCode_key" ON "ledger_accounts"("accountCode");

CREATE TABLE "journal_entries" (
  "id" VARCHAR(30) NOT NULL,
  "reference" VARCHAR(80) NOT NULL,
  "sourceType" VARCHAR(40) NOT NULL,
  "sourceId" VARCHAR(40) NOT NULL,
  "currency" "EventCurrency" NOT NULL,
  "description" VARCHAR(500) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "journal_entries_reference_key" ON "journal_entries"("reference");
CREATE UNIQUE INDEX "journal_entries_sourceType_sourceId_key" ON "journal_entries"("sourceType", "sourceId");
CREATE INDEX "journal_entries_createdAt_currency_idx" ON "journal_entries"("createdAt", "currency");

CREATE TABLE "journal_lines" (
  "id" VARCHAR(30) NOT NULL,
  "journalEntryId" VARCHAR(30) NOT NULL,
  "accountId" VARCHAR(30) NOT NULL,
  "organisationId" VARCHAR(30),
  "currency" "EventCurrency" NOT NULL,
  "debitMinor" INTEGER NOT NULL DEFAULT 0,
  "creditMinor" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "journal_lines_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "journal_lines_accountId_currency_idx" ON "journal_lines"("accountId", "currency");
CREATE INDEX "journal_lines_organisationId_currency_idx" ON "journal_lines"("organisationId", "currency");

ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund_requests" ADD CONSTRAINT "refund_requests_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "settlement_batches" ADD CONSTRAINT "settlement_batches_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "settlement_batches" ADD CONSTRAINT "settlement_batches_requestedByUserId_fkey" FOREIGN KEY ("requestedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "settlement_batches" ADD CONSTRAINT "settlement_batches_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "settlement_lines" ADD CONSTRAINT "settlement_lines_settlementId_fkey" FOREIGN KEY ("settlementId") REFERENCES "settlement_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "settlement_lines" ADD CONSTRAINT "settlement_lines_ticketOrderId_fkey" FOREIGN KEY ("ticketOrderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "ledger_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
