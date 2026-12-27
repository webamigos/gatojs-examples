import { z } from "zod";
import { defineEvents } from "@/shared/lib/events/define-events";
import { DOCUMENT_KINDS } from "./contracts/document-kinds";

export const events = defineEvents({
  "documents.added": z.object({
    documentId: z.string(),
    kind: z.enum(DOCUMENT_KINDS),
  }),
  "documents.deleted": z.object({ documentId: z.string() }),
});
