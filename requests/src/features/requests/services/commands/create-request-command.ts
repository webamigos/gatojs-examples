"use server";

import { nextNumber, withUniqueNumber } from "@/features/numbering/api";
import { startWorkflow } from "@/features/workflows/api";
import { auditActor, trackAudit } from "@/shared/lib/audit";
import { defineCommand } from "@/shared/lib/commands/define-command";
import { runCommand } from "@/shared/lib/commands/run-command";
import { prisma } from "@/shared/lib/prisma";
import type { OperationResult } from "@/shared/types/common";
import { createRequestSchema, toCents } from "../../contracts/request.schemas";
import type { CreatedRequest } from "../../contracts/request.types";
import { requestNumbers } from "../../request-numbers";
import { requestWorkflow } from "../../request-workflow";

const createRequest = defineCommand({
  key: "requests.create",
  module: "requests",
  access: "module",
  input: createRequestSchema,
  failureCode: "requests.create-failed",
  invalidInputCode: () => "requests.invalid",
  events: ["requests.created"],
  run: async (
    { title, amount },
    context,
    emit,
  ): Promise<OperationResult<CreatedRequest>> => {
    const amountCents = toCents(amount);
    const request = await withUniqueNumber(requestNumbers, () =>
      prisma.$transaction(async (tx) => {
        const { number } = await nextNumber(tx, context, requestNumbers);
        const created = await tx.purchaseRequest.create({
          data: {
            organizationId: context.organizationId,
            createdById: context.userId,
            number,
            title,
            amountCents,
          },
          select: { id: true, number: true },
        });
        await startWorkflow(tx, requestWorkflow, context, created.id);
        await emit("requests.created", { requestId: created.id }, { tx });
        return created;
      }),
    );
    await trackAudit({
      ...auditActor(context),
      action: "request.created",
      entityType: "purchase_request",
      entityId: request.id,
      newData: { number: request.number, title, amountCents },
    });
    return { success: true, data: request };
  },
});

export async function createRequestCommand(
  input: unknown,
  confirmation?: unknown,
): Promise<OperationResult<CreatedRequest>> {
  return runCommand(createRequest, input, confirmation);
}
