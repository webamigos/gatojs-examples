import { auditActor, trackAudit } from "@/shared/lib/audit";
import { codedError } from "@/shared/lib/commands/command-errors";
import type {
  CommandContext,
  CommandEmit,
} from "@/shared/lib/commands/define-command";
import { prisma } from "@/shared/lib/prisma";
import type { OperationResult } from "@/shared/types/common";
import { DOCUMENT_UPLOAD_PURPOSE } from "../contracts/document-file";
import type { DocumentKind } from "../contracts/document-kinds";

interface NewDocument {
  title: string;
  kind: DocumentKind;
  day: string;
  uploadId: string;
}

export async function saveDocument(
  context: CommandContext,
  emit: CommandEmit<"documents.added">,
  { title, kind, day, uploadId }: NewDocument,
): Promise<OperationResult<{ id: string }>> {
  const { organizationId, userId } = context;
  const id = await prisma.$transaction(async (tx) => {
    const upload = await tx.upload.findFirst({
      where: {
        id: uploadId,
        organizationId,
        uploadedById: userId,
        purpose: DOCUMENT_UPLOAD_PURPOSE,
      },
      select: { fileName: true },
    });
    if (upload === null) {
      throw codedError("documents.file-missing");
    }
    // WHY: two calls at once with one file: the unique uploadId lets only one of them insert a row.
    const [created] = await tx.customerDocument.createManyAndReturn({
      data: [
        {
          organizationId,
          createdById: userId,
          uploadId,
          fileName: upload.fileName,
          title,
          kind,
          date: new Date(day),
        },
      ],
      skipDuplicates: true,
      select: { id: true },
    });
    if (created === undefined) {
      throw codedError("documents.file-in-use");
    }
    await emit("documents.added", { documentId: created.id, kind }, { tx });
    return created.id;
  });
  await trackAudit({
    ...auditActor(context),
    action: "document.added",
    entityType: "customer_document",
    entityId: id,
    newData: { title, kind, date: day },
  });
  return { success: true, data: { id } };
}
