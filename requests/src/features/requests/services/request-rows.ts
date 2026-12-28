import {
  approvalProgress,
  availableTransitions,
  getStatusViews,
  loadApprovals,
  statusView,
} from "@/features/workflows/server";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import type { RequestRow, RequestWithAuthor } from "../contracts/request.types";
import { requestWorkflow } from "../request-workflow";

export async function requestRows(
  context: OrgContext,
  requests: readonly RequestWithAuthor[],
): Promise<RequestRow[]> {
  const [views, approvals] = await Promise.all([
    getStatusViews(requestWorkflow),
    loadApprovals(requestWorkflow, context, requests),
  ]);
  return Promise.all(
    requests.map(async (request) => {
      const [progress, transitions] = await Promise.all([
        approvalProgress(requestWorkflow, context, request, approvals),
        availableTransitions(requestWorkflow, context, request, approvals),
      ]);
      return {
        id: request.id,
        number: request.number,
        title: request.title,
        amountCents: request.amountCents,
        authorName: request.createdBy?.name ?? null,
        createdAt: request.createdAt,
        status: request.status,
        statusView: statusView(views, request.status),
        ...(progress !== null && { approvalNote: progress.label }),
        transitions,
      };
    }),
  );
}
