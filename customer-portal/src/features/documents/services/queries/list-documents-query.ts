import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { loadPage } from "@/shared/lib/list/load-page";
import { containsText } from "@/shared/lib/list/search-text";
import { prisma } from "@/shared/lib/prisma";
import type { PaginatedResult } from "@/shared/types/common";
import { readDocumentListFilters } from "../../contracts/document-list.schemas";
import type { DocumentRow } from "../../contracts/document.types";
import { calendarDay } from "../calendar-day";

export async function listDocumentsQuery(
  input: unknown,
): Promise<PaginatedResult<DocumentRow>> {
  const { organizationId } = await requireModuleAccess("documents");
  const { page, pageSize, search, kind, sortBy, sortDir } =
    readDocumentListFilters(input);
  const where: Prisma.CustomerDocumentWhereInput = {
    organizationId,
    ...(search === undefined ? {} : { title: containsText(search) }),
    ...(kind === undefined ? {} : { kind }),
  };

  const result = await loadPage({
    page,
    pageSize,
    groups: [
      {
        count: () => prisma.customerDocument.count({ where }),
        find: (window) =>
          prisma.customerDocument.findMany({
            ...window,
            where,
            orderBy: [
              { [sortBy]: sortDir },
              { createdAt: "desc" },
              { id: "asc" },
            ],
            include: { createdBy: { select: { name: true } } },
          }),
      },
    ],
  });
  return {
    ...result,
    items: result.items.map((document) => ({
      id: document.id,
      title: document.title,
      kind: document.kind,
      date: calendarDay(document.date),
      addedBy: document.createdBy?.name ?? null,
      fileName: document.fileName,
      fileUrl: `/api/uploads/${document.uploadId}`,
    })),
  };
}
