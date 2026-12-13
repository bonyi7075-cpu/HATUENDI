ALTER TABLE "tickets" ADD COLUMN "categoryId" VARCHAR(30) NOT NULL;
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ticket_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "tickets_categoryId_idx" ON "tickets"("categoryId");
