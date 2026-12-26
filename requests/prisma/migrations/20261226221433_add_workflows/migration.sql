-- CreateTable
CREATE TABLE "status_changes" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "workflow" TEXT NOT NULL,
    "record_id" UUID NOT NULL,
    "transition" TEXT,
    "from_status" TEXT,
    "to_status" TEXT NOT NULL,
    "reason" TEXT,
    "source" TEXT NOT NULL DEFAULT 'user',
    "actor_user_id" UUID,
    "service_mode" BOOLEAN NOT NULL DEFAULT false,
    "impersonated_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "status_changes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "status_changes_organization_id_workflow_record_id_created_a_idx" ON "status_changes"("organization_id", "workflow", "record_id", "created_at");

-- CreateIndex
CREATE INDEX "status_changes_actor_user_id_idx" ON "status_changes"("actor_user_id");

-- AddForeignKey
ALTER TABLE "status_changes" ADD CONSTRAINT "status_changes_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "status_changes" ADD CONSTRAINT "status_changes_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
