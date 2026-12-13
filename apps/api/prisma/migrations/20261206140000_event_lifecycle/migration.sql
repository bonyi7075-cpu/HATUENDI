CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PUBLISHED', 'CANCELLED', 'COMPLETED');
CREATE TYPE "EventCurrency" AS ENUM ('KES', 'USD');

CREATE TABLE "events" (
  "id" VARCHAR(30) NOT NULL,
  "organisationId" VARCHAR(30) NOT NULL,
  "createdByUserId" VARCHAR(30) NOT NULL,
  "reviewedByUserId" VARCHAR(30),
  "title" VARCHAR(200) NOT NULL,
  "slug" VARCHAR(230) NOT NULL,
  "description" TEXT NOT NULL,
  "category" VARCHAR(80) NOT NULL,
  "venueName" VARCHAR(200) NOT NULL,
  "venueAddress" VARCHAR(500) NOT NULL,
  "city" VARCHAR(120) NOT NULL,
  "countryCode" CHAR(2) NOT NULL DEFAULT 'KE',
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "timezone" VARCHAR(80) NOT NULL DEFAULT 'Africa/Nairobi',
  "currency" "EventCurrency" NOT NULL DEFAULT 'KES',
  "coverImageKey" VARCHAR(500),
  "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
  "reviewNotes" VARCHAR(2000),
  "submittedAt" TIMESTAMP(3),
  "reviewedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "events_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "events_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "events_reviewedByUserId_fkey" FOREIGN KEY ("reviewedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");
CREATE INDEX "events_status_startsAt_idx" ON "events"("status", "startsAt");
CREATE INDEX "events_organisationId_status_startsAt_idx" ON "events"("organisationId", "status", "startsAt");
CREATE INDEX "events_city_startsAt_idx" ON "events"("city", "startsAt");
