"use server";

import { auditActor, trackAudit } from "@/shared/lib/audit";
import { failure } from "@/shared/lib/commands/command-errors";
import { defineCommand } from "@/shared/lib/commands/define-command";
import { runCommand } from "@/shared/lib/commands/run-command";
import { prisma } from "@/shared/lib/prisma";
import type { OperationResult } from "@/shared/types/common";
import { decideRequestSchema } from "../../contracts/request.schemas";

const auditActions = {
  APPROVED: "request.approved",
  REJECTED: "request.rejected",
} as const;

const decideRequest = defineCommand({
  key: "requests.decide",
  module: "requests",
  access: "module",
  permission: "requests.decide",
  input: decideRequestSchema,
  failureCode: "requests.decide-failed",
  deniedCode: "core.denied",
  invalidInputCode: () => "core.invalid-input",
  events: ["requests.decided"],
  run: async (
    { requestId, decision },
    context,
    emit,
  ): Promise<OperationResult<void>> => {
    const decided = await prisma.$transaction(async (tx) => {
      const { count } = await tx.purchaseRequest.updateMany({
        where: {
          id: requestId,
          organizationId: context.organizationId,
          status: "PENDING",
        },
        data: { status: decision },
      });
      if (count === 0) {
        return false;
      }
      await emit("requests.decided", { requestId, decision }, { tx });
      return true;
    });
    if (!decided) {
      return failure("requests.already-decided");
    }
    await trackAudit({
      ...auditActor(context),
      action: auditActions[decision],
      entityType: "purchase_request",
      entityId: requestId,
      oldData: { status: "PENDING" },
      newData: { status: decision },
    });
    return { success: true };
  },
});

export async function decideRequestCommand(
  input: unknown,
  confirmation?: unknown,
): Promise<OperationResult<void>> {
  return runCommand(decideRequest, input, confirmation);
}
