"use server";

import { can } from "@/shared/lib/auth/permissions";
import { codedError } from "@/shared/lib/commands/command-errors";
import { defineCommand } from "@/shared/lib/commands/define-command";
import { runCommand } from "@/shared/lib/commands/run-command";
import { calendarDayInTimeZone } from "@/shared/lib/timezone";
import type { OperationResult } from "@/shared/types/common";
import { FROM_CUSTOMER } from "../../contracts/document-kinds";
import { sendDocumentSchema } from "../../contracts/document.schemas";
import { saveDocument } from "../save-document";

const sendDocument = defineCommand({
  key: "documents.send",
  module: "documents",
  access: "module",
  input: sendDocumentSchema,
  failureCode: "documents.send-failed",
  deniedCode: "core.denied",
  invalidInputCode: () => "documents.invalid",
  events: ["documents.added"],
  run: async ({ title, uploadId }, context, emit) => {
    if (can(context, "documents.manage")) {
      throw codedError("documents.only-customers-send");
    }
    return saveDocument(context, emit, {
      title,
      kind: FROM_CUSTOMER,
      day: calendarDayInTimeZone(new Date(), context.timezone),
      uploadId,
    });
  },
});

export async function sendDocumentCommand(
  input: unknown,
  confirmation?: unknown,
): Promise<OperationResult<{ id: string }>> {
  return runCommand(sendDocument, input, confirmation);
}
