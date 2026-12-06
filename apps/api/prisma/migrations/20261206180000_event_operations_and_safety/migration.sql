CREATE TYPE "ReadinessCategory" AS ENUM ('LICENSING', 'VENUE', 'SAFETY', 'SECURITY', 'MEDICAL', 'ARTISTS', 'PRODUCTION', 'ACCESSIBILITY', 'INSURANCE', 'TICKETING', 'STAFFING', 'OTHER');
CREATE TYPE "ReadinessStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'BLOCKED', 'COMPLETE');
CREATE TYPE "IncidentSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "IncidentStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');
CREATE TYPE "EventStaffRole" AS ENUM ('GATE_STAFF', 'EVENT_OPERATIONS', 'SAFETY_LEAD', 'MEDICAL_LEAD', 'SECURITY_LEAD', 'RUNNER', 'FINANCE');
CREATE TYPE "EventStaffStatus" AS ENUM ('ACTIVE', 'REVOKED');
CREATE TYPE "RunOfShowStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED');

CREATE TABLE "event_readiness_tasks" (
  "id" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "category" "ReadinessCategory" NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "description" VARCHAR(2000),
  "status" "ReadinessStatus" NOT NULL DEFAULT 'NOT_STARTED',
  "isRequired" BOOLEAN NOT NULL DEFAULT true,
  "dueAt" TIMESTAMP(3),
  "assignedToUserId" VARCHAR(30),
  "createdByUserId" VARCHAR(30) NOT NULL,
  "completedByUserId" VARCHAR(30),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_readiness_tasks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "event_readiness_tasks_eventId_status_isRequired_idx" ON "event_readiness_tasks"("eventId", "status", "isRequired");
CREATE INDEX "event_readiness_tasks_assignedToUserId_status_idx" ON "event_readiness_tasks"("assignedToUserId", "status");

CREATE TABLE "event_incidents" (
  "id" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "reportedByUserId" VARCHAR(30) NOT NULL,
  "assignedToUserId" VARCHAR(30),
  "category" VARCHAR(80) NOT NULL,
  "severity" "IncidentSeverity" NOT NULL,
  "status" "IncidentStatus" NOT NULL DEFAULT 'OPEN',
  "summary" VARCHAR(180) NOT NULL,
  "description" VARCHAR(4000) NOT NULL,
  "location" VARCHAR(180),
  "escalationRequired" BOOLEAN NOT NULL DEFAULT false,
  "actionTaken" VARCHAR(4000),
  "acknowledgedAt" TIMESTAMP(3),
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_incidents_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "event_incidents_eventId_status_severity_idx" ON "event_incidents"("eventId", "status", "severity");
CREATE INDEX "event_incidents_assignedToUserId_status_idx" ON "event_incidents"("assignedToUserId", "status");

CREATE TABLE "event_staff_assignments" (
  "id" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "userId" VARCHAR(30) NOT NULL,
  "role" "EventStaffRole" NOT NULL,
  "zoneName" VARCHAR(120),
  "status" "EventStaffStatus" NOT NULL DEFAULT 'ACTIVE',
  "assignedByUserId" VARCHAR(30) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_staff_assignments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "event_staff_assignments_eventId_userId_role_key" ON "event_staff_assignments"("eventId", "userId", "role");
CREATE INDEX "event_staff_assignments_eventId_status_role_idx" ON "event_staff_assignments"("eventId", "status", "role");
CREATE INDEX "event_staff_assignments_userId_status_idx" ON "event_staff_assignments"("userId", "status");

CREATE TABLE "run_of_show_items" (
  "id" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "sequence" INTEGER NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "description" VARCHAR(2000),
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "status" "RunOfShowStatus" NOT NULL DEFAULT 'PLANNED',
  "assignedToUserId" VARCHAR(30),
  "createdByUserId" VARCHAR(30) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "run_of_show_items_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "run_of_show_items_eventId_sequence_key" ON "run_of_show_items"("eventId", "sequence");
CREATE INDEX "run_of_show_items_eventId_startsAt_idx" ON "run_of_show_items"("eventId", "startsAt");

CREATE TABLE "event_zones" (
  "id" VARCHAR(30) NOT NULL,
  "eventId" VARCHAR(30) NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "description" VARCHAR(1000),
  "capacity" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_zones_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "event_zones_eventId_name_key" ON "event_zones"("eventId", "name");
CREATE INDEX "event_zones_eventId_idx" ON "event_zones"("eventId");

ALTER TABLE "event_readiness_tasks" ADD CONSTRAINT "event_readiness_tasks_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_readiness_tasks" ADD CONSTRAINT "event_readiness_tasks_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_readiness_tasks" ADD CONSTRAINT "event_readiness_tasks_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_readiness_tasks" ADD CONSTRAINT "event_readiness_tasks_completedByUserId_fkey" FOREIGN KEY ("completedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_incidents" ADD CONSTRAINT "event_incidents_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_incidents" ADD CONSTRAINT "event_incidents_reportedByUserId_fkey" FOREIGN KEY ("reportedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_incidents" ADD CONSTRAINT "event_incidents_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_staff_assignments" ADD CONSTRAINT "event_staff_assignments_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_staff_assignments" ADD CONSTRAINT "event_staff_assignments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_staff_assignments" ADD CONSTRAINT "event_staff_assignments_assignedByUserId_fkey" FOREIGN KEY ("assignedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "run_of_show_items" ADD CONSTRAINT "run_of_show_items_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "run_of_show_items" ADD CONSTRAINT "run_of_show_items_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "run_of_show_items" ADD CONSTRAINT "run_of_show_items_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "event_zones" ADD CONSTRAINT "event_zones_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
