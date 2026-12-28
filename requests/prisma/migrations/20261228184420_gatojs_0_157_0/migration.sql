-- AlterTable
ALTER TABLE "status_changes" ADD COLUMN     "approval_for" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "approval_round" TEXT,
ADD COLUMN     "imported_author" TEXT,
ADD COLUMN     "kept_values" JSONB;

-- CreateTable
CREATE TABLE "workflow_mail_settings" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "last_sent_at" TIMESTAMPTZ,

    CONSTRAINT "workflow_mail_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workflow_mail_settings_user_id_idx" ON "workflow_mail_settings"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_mail_settings_organization_id_user_id_key" ON "workflow_mail_settings"("organization_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "status_changes_organization_id_approval_round_actor_user_id_key" ON "status_changes"("organization_id", "approval_round", "actor_user_id");

-- AddForeignKey
ALTER TABLE "workflow_mail_settings" ADD CONSTRAINT "workflow_mail_settings_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_mail_settings" ADD CONSTRAINT "workflow_mail_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
