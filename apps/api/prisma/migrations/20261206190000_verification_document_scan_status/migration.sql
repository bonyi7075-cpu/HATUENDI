CREATE TYPE "DocumentScanStatus" AS ENUM ('PENDING_SCAN', 'CLEAN', 'INFECTED');
ALTER TABLE "organisation_verifications"
  ADD COLUMN "documentScanStatus" "DocumentScanStatus" NOT NULL DEFAULT 'PENDING_SCAN';
