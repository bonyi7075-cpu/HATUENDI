ALTER TABLE "organisation_verifications"
  ADD COLUMN "scanClaimedAt" TIMESTAMP(3),
  ADD COLUMN "scanAttemptCount" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX "organisation_verifications_documentScanStatus_scanClaimedAt_idx"
  ON "organisation_verifications"("documentScanStatus", "scanClaimedAt");
