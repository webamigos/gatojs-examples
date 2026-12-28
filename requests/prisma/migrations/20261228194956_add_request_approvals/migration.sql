-- AlterTable
ALTER TABLE "purchase_requests" ADD COLUMN     "status_since" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "purchase_requests_organization_id_status_status_since_idx" ON "purchase_requests"("organization_id", "status", "status_since");
