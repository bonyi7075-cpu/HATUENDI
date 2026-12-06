CREATE TYPE "OrderStatus" AS ENUM ('PENDING_PAYMENT', 'PAID', 'EXPIRED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED');
CREATE TYPE "PaymentProvider" AS ENUM ('PESAPAL');
CREATE TYPE "PaymentStatus" AS ENUM ('INITIATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'REVERSED', 'REFUNDED');
CREATE TYPE "TicketStatus" AS ENUM ('VALID', 'USED', 'VOID', 'REFUNDED');

CREATE TABLE "ticket_orders" (
  "id" VARCHAR(30) NOT NULL,
  "reference" VARCHAR(50) NOT NULL,
  "buyerUserId" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "currency" "EventCurrency" NOT NULL,
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
  "totalMinor" INTEGER NOT NULL,
  "commissionMinor" INTEGER NOT NULL,
  "organiserNetMinor" INTEGER NOT NULL,
  "commissionBps" INTEGER NOT NULL DEFAULT 1000,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ticket_orders_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ticket_orders_reference_key" ON "ticket_orders"("reference");
CREATE INDEX "ticket_orders_buyerUserId_createdAt_idx" ON "ticket_orders"("buyerUserId", "createdAt");
CREATE INDEX "ticket_orders_eventId_status_idx" ON "ticket_orders"("eventId", "status");
CREATE INDEX "ticket_orders_status_expiresAt_idx" ON "ticket_orders"("status", "expiresAt");

CREATE TABLE "ticket_order_items" (
  "id" VARCHAR(30) NOT NULL,
  "orderId" VARCHAR(30) NOT NULL,
  "ticketTypeId" VARCHAR(30) NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPriceMinor" INTEGER NOT NULL,
  "lineTotalMinor" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ticket_order_items_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ticket_order_items_orderId_ticketTypeId_key" ON "ticket_order_items"("orderId", "ticketTypeId");

CREATE TABLE "payments" (
  "id" VARCHAR(30) NOT NULL,
  "orderId" VARCHAR(30) NOT NULL,
  "provider" "PaymentProvider" NOT NULL,
  "status" "PaymentStatus" NOT NULL DEFAULT 'INITIATED',
  "amountMinor" INTEGER NOT NULL,
  "currency" "EventCurrency" NOT NULL,
  "providerReference" VARCHAR(50) NOT NULL,
  "externalTrackingId" VARCHAR(120),
  "confirmationCode" VARCHAR(120),
  "paymentMethod" VARCHAR(80),
  "providerStatus" VARCHAR(120),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "payments_providerReference_key" ON "payments"("providerReference");
CREATE UNIQUE INDEX "payments_externalTrackingId_key" ON "payments"("externalTrackingId");
CREATE INDEX "payments_orderId_status_idx" ON "payments"("orderId", "status");

CREATE TABLE "tickets" (
  "id" VARCHAR(30) NOT NULL,
  "orderId" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "ticketTypeId" VARCHAR(30) NOT NULL,
  "ticketCode" VARCHAR(40) NOT NULL,
  "status" "TicketStatus" NOT NULL DEFAULT 'VALID',
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "usedAt" TIMESTAMP(3),
  "usedByUserId" VARCHAR(30),
  CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "tickets_ticketCode_key" ON "tickets"("ticketCode");
CREATE INDEX "tickets_eventId_status_idx" ON "tickets"("eventId", "status");
CREATE INDEX "tickets_orderId_idx" ON "tickets"("orderId");

ALTER TABLE "ticket_orders" ADD CONSTRAINT "ticket_orders_buyerUserId_fkey" FOREIGN KEY ("buyerUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ticket_orders" ADD CONSTRAINT "ticket_orders_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ticket_order_items" ADD CONSTRAINT "ticket_order_items_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ticket_order_items" ADD CONSTRAINT "ticket_order_items_ticketTypeId_fkey" FOREIGN KEY ("ticketTypeId") REFERENCES "ticket_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_ticketTypeId_fkey" FOREIGN KEY ("ticketTypeId") REFERENCES "ticket_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_usedByUserId_fkey" FOREIGN KEY ("usedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
