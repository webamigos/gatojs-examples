"use server";

import { deleteObject, organizationScope } from "@/features/storage/api";
import { auditActor, trackAudit } from "@/shared/lib/audit";
import { failure } from "@/shared/lib/commands/command-errors";
import {
  defineCommand,
  type CommandContext,
} from "@/shared/lib/commands/define-command";
import { runCommand } from "@/shared/lib/commands/run-command";
import { logger } from "@/shared/lib/logger";
import { prisma } from "@/shared/lib/prisma";
import type { OperationResult } from "@/shared/types/common";
import { deleteDocumentSchema } from "../../contracts/document.schemas";

async function deleteStoredFile(
  { organizationId }: CommandContext,
  key: string,
): Promise<void> {
  try {
    await deleteObject(organizationScope({ organizationId }), key);
  } catch (error) {
    // WHY: nobody can open the file without its row, and the daily job of uploads deletes it.
    logger.error("document file delete failed", { organizationId, err: error });
  }
}

const deleteDocument = defineCommand({
  key: "documents.delete",
  module: "documents",
  access: "module",
  permission: "documents.manage",
  input: deleteDocumentSchema,
  failureCode: "documents.delete-failed",
  deniedCode: "core.denied",
  invalidInputCode: () => "documents.invalid",
  events: ["documents.deleted", "uploads.deleted"],
  run: async ({ id }, context, emit): Promise<OperationResult> => {
    const { organizationId } = context;
    const document = await prisma.customerDocument.findFirst({
      where: { id, organizationId },
      select: { title: true, kind: true, uploadId: true },
    });
    if (document === null) {
      return failure("documents.not-found");
    }
    const { title, kind, uploadId } = document;
    const upload = await prisma.upload.findFirst({
      where: { id: uploadId, organizationId },
      select: { key: true },
    });
    await prisma.$transaction(async (tx) => {
      await tx.customerDocument.deleteMany({ where: { id, organizationId } });
      await emit("documents.deleted", { documentId: id }, { tx });
      if (upload !== null) {
        await tx.upload.deleteMany({ where: { id: uploadId, organizationId } });
        await emit("uploads.deleted", { uploadId }, { tx });
      }
    });
    if (upload !== null) {
      await deleteStoredFile(context, upload.key);
    }
    await trackAudit({
      ...auditActor(context),
      action: "document.deleted",
      entityType: "customer_document",
      entityId: id,
      oldData: { title, kind },
    });
    return { success: true };
  },
});

export async function deleteDocumentCommand(
  input: unknown,
  confirmation?: unknown,
): Promise<OperationResult> {
  return runCommand(deleteDocument, input, confirmation);
}
