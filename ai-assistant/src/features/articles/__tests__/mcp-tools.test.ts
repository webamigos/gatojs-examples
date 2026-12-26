import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../services/queries/search-articles-query", () => ({
  searchArticlesQuery: vi.fn(),
}));

import { mcpTools } from "../mcp-tools";
import { searchArticlesQuery } from "../services/queries/search-articles-query";

const article = (title: string) => ({
  id: `id-${title}`,
  title,
  body: "Text",
  updatedAt: new Date("2026-12-01T10:00:00.000Z"),
});

const { input, run } = mcpTools.tools["articles.search"];

beforeEach(() => {
  vi.mocked(searchArticlesQuery).mockReset();
});

describe("articles.search", () => {
  it("reads the first 10 articles when the app sends nothing", () => {
    expect(input.parse({})).toEqual({ limit: 10, offset: 0 });
  });

  it.each([{ text: " " }, { limit: 0 }, { limit: 21 }, { offset: -1 }])(
    "refuses %j",
    (sent) => {
      expect(input.safeParse(sent).success).toBe(false);
    },
  );

  it("returns the text without the id and says that there is more", async () => {
    vi.mocked(searchArticlesQuery).mockResolvedValue([
      article("Travel"),
      article("Holidays"),
    ]);

    expect(await run({ text: "a", limit: 1, offset: 3 })).toEqual({
      items: [
        {
          title: "Travel",
          body: "Text",
          updatedAt: "2026-12-01T10:00:00.000Z",
        },
      ],
      hasMore: true,
    });
    expect(searchArticlesQuery).toHaveBeenCalledWith({
      text: "a",
      limit: 2,
      offset: 3,
    });
  });
});
