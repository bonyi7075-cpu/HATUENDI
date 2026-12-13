CREATE TYPE "PaymentStatus" AS ENUM ('INITIATED', 'SUCCESSFUL', 'FAILED', 'REFUNDED', 'REFUND_REQUIRED');
ALTER TABLE "organisations" ADD COLUMN "paymentSubaccountId" VARCHAR(100);
CREATE TABLE "payments" (
 "id" VARCHAR(30) NOT NULL, "orderId" VARCHAR(30) NOT NULL, "userId" VARCHAR(30) NOT NULL,
 "provider" VARCHAR(40) NOT NULL DEFAULT 'FLUTTERWAVE', "txRef" VARCHAR(80) NOT NULL,
 "providerTransactionId" VARCHAR(80), "checkoutUrl" VARCHAR(1000),
 "amountMinor" INTEGER NOT NULL, "platformFeeMinor" INTEGER NOT NULL, "organiserNetMinor" INTEGER NOT NULL,
 "currency" "EventCurrency" NOT NULL, "status" "PaymentStatus" NOT NULL DEFAULT 'INITIATED',
 "verifiedAt" TIMESTAMP(3), "rawProviderStatus" VARCHAR(80),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "payments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "payments_txRef_key" ON "payments"("txRef");
CREATE UNIQUE INDEX "payments_providerTransactionId_key" ON "payments"("providerTransactionId");
CREATE INDEX "payments_orderId_status_idx" ON "payments"("orderId","status");
CREATE INDEX "payments_userId_createdAt_idx" ON "payments"("userId","createdAt");
