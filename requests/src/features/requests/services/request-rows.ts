import {
  availableTransitions,
  getStatusViews,
  statusView,
} from "@/features/workflows/server";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import type { RequestRow, RequestWithAuthor } from "../contracts/request.types";
import { requestWorkflow } from "../request-workflow";

export async function requestRows(
  context: OrgContext,
  requests: readonly RequestWithAuthor[],
): Promise<RequestRow[]> {
  const views = await getStatusViews(requestWorkflow);
  return Promise.all(
    requests.map(async (request) => ({
      id: request.id,
      number: request.number,
      title: request.title,
      amountCents: request.amountCents,
      authorName: request.createdBy?.name ?? null,
      createdAt: request.createdAt,
      status: request.status,
      statusView: statusView(views, request.status),
      transitions: await availableTransitions(
        requestWorkflow,
        context,
        request,
      ),
    })),
  );
}
