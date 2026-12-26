import { z } from "zod";
import {
  defineMcpTools,
  defineQueryTool,
} from "@/shared/lib/mcp-tools/define-mcp-tools";
import { searchArticlesQuery } from "./services/queries/search-articles-query";

export const mcpTools = defineMcpTools("articles", {
  "articles.search": defineQueryTool({
    title: "Search company articles",
    description:
      "Returns the internal articles of the organization, such as rules for holidays, travel and equipment, with their full text. Use it to answer questions about how things work in the company. Search with one word, or leave text out to read all articles. When hasMore is true, add the number of returned items to offset to read on.",
    input: z.object({
      text: z.string().trim().min(1).max(100).optional(),
      limit: z.number().int().min(1).max(20).default(10),
      offset: z.number().int().min(0).max(10_000).default(0),
    }),
    output: z.object({
      items: z.array(
        z.object({
          title: z.string(),
          body: z.string(),
          updatedAt: z.iso.datetime(),
        }),
      ),
      hasMore: z.boolean(),
    }),
    run: async ({ text, limit, offset }) => {
      const rows = await searchArticlesQuery({
        text,
        limit: limit + 1,
        offset,
      });
      return {
        items: rows.slice(0, limit).map(({ title, body, updatedAt }) => ({
          title,
          body,
          updatedAt: updatedAt.toISOString(),
        })),
        hasMore: rows.length > limit,
      };
    },
  }),
});
