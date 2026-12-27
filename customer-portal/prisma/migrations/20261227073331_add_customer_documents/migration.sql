-- CreateEnum
CREATE TYPE "CustomerDocumentKind" AS ENUM ('OFFER', 'ORDER', 'DELIVERY_NOTE', 'INVOICE', 'FROM_CUSTOMER');

-- CreateTable
CREATE TABLE "customer_documents" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "created_by_id" UUID,
    "upload_id" UUID NOT NULL,
    "file_name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "CustomerDocumentKind" NOT NULL,
    "date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "customer_documents_upload_id_key" ON "customer_documents"("upload_id");

-- CreateIndex
CREATE INDEX "customer_documents_organization_id_date_idx" ON "customer_documents"("organization_id", "date");

-- CreateIndex
CREATE INDEX "customer_documents_created_by_id_idx" ON "customer_documents"("created_by_id");

-- AddForeignKey
ALTER TABLE "customer_documents" ADD CONSTRAINT "customer_documents_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_documents" ADD CONSTRAINT "customer_documents_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
