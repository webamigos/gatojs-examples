import { z } from "zod";
import { defineCommandHooks } from "@/shared/lib/commands/define-command";
import { prisma } from "@/shared/lib/prisma";
import { DomainError } from "@/shared/utils/error-handling";

const deleteUploadInput = z.object({ id: z.uuid() });

export const commandHooks = defineCommandHooks({
  "uploads.delete": {
    id: "documents.keep-files-of-documents",
    before: async (input, { organizationId }) => {
      const { id } = deleteUploadInput.parse(input);
      const document = await prisma.customerDocument.findFirst({
        where: { uploadId: id, organizationId },
        select: { id: true },
      });
      if (document !== null) {
        throw new DomainError("documents.file-in-use", {
          code: "documents.file-in-use",
        });
      }
    },
  },
});
