import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { loadPage } from "@/shared/lib/list/load-page";
import { containsText } from "@/shared/lib/list/search-text";
import { prisma } from "@/shared/lib/prisma";
import type { PaginatedResult } from "@/shared/types/common";
import { readRequestListFilters } from "../../contracts/request-list.schemas";
import type { RequestRow } from "../../contracts/request.types";

function searchWhere(
  search: string | undefined,
): Prisma.PurchaseRequestWhereInput {
  if (search === undefined) {
    return {};
  }
  const text = containsText(search);
  return { OR: [{ number: text }, { title: text }] };
}

export async function listRequestsQuery(
  input: unknown,
): Promise<PaginatedResult<RequestRow>> {
  const { organizationId } = await requireModuleAccess("requests");
  const { page, pageSize, search, sortBy, sortDir } =
    readRequestListFilters(input);
  const where = { organizationId, ...searchWhere(search) };

  const result = await loadPage({
    page,
    pageSize,
    groups: [
      {
        count: () => prisma.purchaseRequest.count({ where }),
        find: (window) =>
          prisma.purchaseRequest.findMany({
            ...window,
            where,
            orderBy: [
              { [sortBy]: sortDir },
              { createdAt: "desc" },
              { id: "asc" },
            ],
            select: {
              id: true,
              number: true,
              title: true,
              amountCents: true,
              status: true,
              createdAt: true,
              createdBy: { select: { name: true } },
            },
          }),
      },
    ],
  });
  return {
    ...result,
    items: result.items.map(({ createdBy, ...request }) => ({
      ...request,
      authorName: createdBy?.name ?? null,
    })),
  };
}
