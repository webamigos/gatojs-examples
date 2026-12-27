import type { ApiKeyContext } from "@/features/api-keys/services/authenticate-api-key";
import {
  rowsOfWindow,
  toOffsetPage,
  type OffsetPage,
  type OffsetWindow,
} from "@/shared/lib/list/offset-window";
import { prisma } from "@/shared/lib/prisma";
import type { ApiDocument } from "../contracts/document.types";
import { calendarDay } from "./calendar-day";

export async function listDocumentsForApiKey(
  { organizationId }: ApiKeyContext,
  window: OffsetWindow,
): Promise<OffsetPage<ApiDocument>> {
  const rows = await prisma.customerDocument.findMany({
    ...rowsOfWindow(window),
    where: { organizationId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      kind: true,
      date: true,
      fileName: true,
      createdAt: true,
    },
  });
  const { items, hasMore } = toOffsetPage(rows, window);
  return {
    items: items.map(({ date, createdAt, ...document }) => ({
      ...document,
      date: calendarDay(date),
      createdAt: createdAt.toISOString(),
    })),
    hasMore,
  };
}
