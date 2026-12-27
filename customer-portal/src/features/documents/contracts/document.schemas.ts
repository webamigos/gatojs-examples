import { z } from "zod";
import { idSchema } from "@/shared/lib/ids";
import { STAFF_DOCUMENT_KINDS } from "./document-kinds";

export const TITLE_MAX_LENGTH = 200;

const titleSchema = z.string().trim().min(1).max(TITLE_MAX_LENGTH);

export const sendDocumentSchema = z.object({
  title: titleSchema,
  uploadId: idSchema,
});

export const addDocumentSchema = sendDocumentSchema.extend({
  kind: z.enum(STAFF_DOCUMENT_KINDS),
  date: z.iso.date(),
});

export const deleteDocumentSchema = z.object({ id: idSchema });
