"use server";

import { defineCommand } from "@/shared/lib/commands/define-command";
import { runCommand } from "@/shared/lib/commands/run-command";
import type { OperationResult } from "@/shared/types/common";
import { addDocumentSchema } from "../../contracts/document.schemas";
import { saveDocument } from "../save-document";

const addDocument = defineCommand({
  key: "documents.add",
  module: "documents",
  access: "module",
  permission: "documents.manage",
  input: addDocumentSchema,
  failureCode: "documents.add-failed",
  deniedCode: "core.denied",
  invalidInputCode: () => "documents.invalid",
  events: ["documents.added"],
  run: ({ title, kind, date, uploadId }, context, emit) =>
    saveDocument(context, emit, { title, kind, day: date, uploadId }),
});

export async function addDocumentCommand(
  input: unknown,
  confirmation?: unknown,
): Promise<OperationResult<{ id: string }>> {
  return runCommand(addDocument, input, confirmation);
}
