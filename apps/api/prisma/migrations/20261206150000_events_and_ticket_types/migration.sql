CREATE TYPE "EventStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PUBLISHED', 'CANCELLED', 'COMPLETED');
CREATE TYPE "EventCurrency" AS ENUM ('KES', 'USD');

CREATE TABLE "venues" (
  "id" VARCHAR(30) NOT NULL,
  "name" VARCHAR(180) NOT NULL,
  "address" VARCHAR(300) NOT NULL,
  "city" VARCHAR(100) NOT NULL,
  "countryCode" CHAR(2) NOT NULL DEFAULT 'KE',
  "capacity" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "venues_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "venues_city_name_idx" ON "venues"("city", "name");

CREATE TABLE "artists" (
  "id" VARCHAR(30) NOT NULL,
  "name" VARCHAR(180) NOT NULL,
  "description" VARCHAR(2000),
  "imageKey" VARCHAR(500),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "artists_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "artists_name_key" ON "artists"("name");

CREATE TABLE "events" (
  "id" VARCHAR(30) NOT NULL,
  "organisationId" VARCHAR(30) NOT NULL,
  "venueId" VARCHAR(30) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "slug" VARCHAR(220) NOT NULL,
  "description" VARCHAR(10000) NOT NULL,
  "status" "EventStatus" NOT NULL DEFAULT 'DRAFT',
  "currency" "EventCurrency" NOT NULL DEFAULT 'KES',
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "timezone" VARCHAR(80) NOT NULL DEFAULT 'Africa/Nairobi',
  "ageRestriction" INTEGER,
  "submittedAt" TIMESTAMP(3),
  "reviewedAt" TIMESTAMP(3),
  "reviewedById" VARCHAR(30),
  "reviewNotes" VARCHAR(2000),
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");
CREATE INDEX "events_status_startsAt_idx" ON "events"("status", "startsAt");
CREATE INDEX "events_organisationId_createdAt_idx" ON "events"("organisationId", "createdAt");

CREATE TABLE "event_artists" (
  "eventId" VARCHAR(30) NOT NULL,
  "artistId" VARCHAR(30) NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "event_artists_pkey" PRIMARY KEY ("eventId", "artistId")
);
CREATE INDEX "event_artists_artistId_idx" ON "event_artists"("artistId");

CREATE TABLE "ticket_types" (
  "id" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "description" VARCHAR(500),
  "priceMinor" INTEGER NOT NULL,
  "quantity" INTEGER NOT NULL,
  "soldQuantity" INTEGER NOT NULL DEFAULT 0,
  "salesStartAt" TIMESTAMP(3),
  "salesEndAt" TIMESTAMP(3),
  "maxPerOrder" INTEGER NOT NULL DEFAULT 10,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ticket_types_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ticket_types_eventId_name_key" ON "ticket_types"("eventId", "name");
CREATE INDEX "ticket_types_eventId_isActive_idx" ON "ticket_types"("eventId", "isActive");

ALTER TABLE "events" ADD CONSTRAINT "events_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "events" ADD CONSTRAINT "events_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "venues"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_artists" ADD CONSTRAINT "event_artists_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "event_artists" ADD CONSTRAINT "event_artists_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "artists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ticket_types" ADD CONSTRAINT "ticket_types_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
