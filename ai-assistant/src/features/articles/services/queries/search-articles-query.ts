import "server-only";

import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { containsText } from "@/shared/lib/list/search-text";
import { prisma } from "@/shared/lib/prisma";
import type { ArticleRow } from "../../contracts/articles.types";

interface ArticleSearch {
  text?: string;
  limit: number;
  offset: number;
}

export async function searchArticlesQuery({
  text,
  limit,
  offset,
}: ArticleSearch): Promise<ArticleRow[]> {
  const { organizationId } = await requireModuleAccess("articles");
  const matches =
    text === undefined
      ? {}
      : { OR: [{ title: containsText(text) }, { body: containsText(text) }] };
  return prisma.article.findMany({
    where: { organizationId, ...matches },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: limit,
    skip: offset,
    select: { id: true, title: true, body: true, updatedAt: true },
  });
}
