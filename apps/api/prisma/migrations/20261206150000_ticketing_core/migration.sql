CREATE TYPE "TicketOrderStatus" AS ENUM ('PENDING_PAYMENT', 'PAID', 'EXPIRED', 'CANCELLED', 'REFUNDED');
CREATE TYPE "TicketStatus" AS ENUM ('ISSUED', 'USED', 'VOIDED', 'REFUNDED');
CREATE TABLE "ticket_categories" (
 "id" VARCHAR(30) NOT NULL, "eventId" VARCHAR(30) NOT NULL, "name" VARCHAR(100) NOT NULL,
 "description" VARCHAR(500), "priceMinor" INTEGER NOT NULL, "currency" "EventCurrency" NOT NULL,
 "totalQuantity" INTEGER NOT NULL, "availableQuantity" INTEGER NOT NULL, "maxPerOrder" INTEGER NOT NULL DEFAULT 10,
 "salesStartAt" TIMESTAMP(3), "salesEndAt" TIMESTAMP(3), "isActive" BOOLEAN NOT NULL DEFAULT true,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "ticket_categories_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "ticket_categories_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ticket_categories_eventId_name_key" ON "ticket_categories"("eventId","name");
CREATE INDEX "ticket_categories_eventId_isActive_idx" ON "ticket_categories"("eventId","isActive");
CREATE TABLE "ticket_orders" (
 "id" VARCHAR(30) NOT NULL, "reference" VARCHAR(40) NOT NULL, "userId" VARCHAR(30) NOT NULL,
 "buyerEmail" VARCHAR(320) NOT NULL, "buyerPhone" VARCHAR(30) NOT NULL, "currency" "EventCurrency" NOT NULL,
 "totalMinor" INTEGER NOT NULL, "status" "TicketOrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
 "expiresAt" TIMESTAMP(3) NOT NULL, "paidAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "ticket_orders_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "ticket_orders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "ticket_orders_reference_key" ON "ticket_orders"("reference");
CREATE INDEX "ticket_orders_status_expiresAt_idx" ON "ticket_orders"("status","expiresAt");
CREATE INDEX "ticket_orders_userId_createdAt_idx" ON "ticket_orders"("userId","createdAt");
CREATE TABLE "ticket_order_items" (
 "id" VARCHAR(30) NOT NULL, "orderId" VARCHAR(30) NOT NULL, "categoryId" VARCHAR(30) NOT NULL,
 "quantity" INTEGER NOT NULL, "unitPriceMinor" INTEGER NOT NULL, "lineTotalMinor" INTEGER NOT NULL,
 CONSTRAINT "ticket_order_items_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "ticket_order_items_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "ticket_order_items_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ticket_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "ticket_order_items_categoryId_idx" ON "ticket_order_items"("categoryId");
CREATE TABLE "tickets" (
 "id" VARCHAR(30) NOT NULL, "orderId" VARCHAR(30) NOT NULL, "ticketCode" VARCHAR(40) NOT NULL,
 "qrTokenHash" VARCHAR(64) NOT NULL, "attendeeName" VARCHAR(200) NOT NULL,
 "status" "TicketStatus" NOT NULL DEFAULT 'ISSUED', "checkedInAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "tickets_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "tickets_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ticket_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "tickets_ticketCode_key" ON "tickets"("ticketCode");
CREATE UNIQUE INDEX "tickets_qrTokenHash_key" ON "tickets"("qrTokenHash");
CREATE INDEX "tickets_orderId_status_idx" ON "tickets"("orderId","status");
