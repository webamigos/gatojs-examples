"use server";

import { defineCommand } from "@/shared/lib/commands/define-command";
import { runCommand } from "@/shared/lib/commands/run-command";
import type { OperationResult } from "@/shared/types/common";
import {
  createReportSchema,
  reportSchema,
  type Report,
} from "../../contracts/reports.schemas";
import { reportsService } from "../reports-service";

type CreateReportResult = OperationResult<Report>;

const createReport = defineCommand({
  key: "reports.create-report",
  module: "reports",
  access: "module",
  input: createReportSchema,
  failureCode: "reports.create-report-failed",
  deniedCode: "reports.create-report-denied",
  invalidInputCode: () => "reports.create-report-invalid",
  run: async ({ requestId, title }, context): Promise<CreateReportResult> => {
    const report = await reportsService.call(context, {
      method: "POST",
      path: "/v1/reports",
      body: { title },
      idempotencyKey: requestId,
      response: reportSchema,
      errors: { "quota-exceeded": "reports.quota-exceeded" },
    });
    return { success: true, data: report };
  },
});

export async function createReportCommand(
  input: unknown,
  confirmation?: unknown,
): Promise<CreateReportResult> {
  return runCommand(createReport, input, confirmation);
}
