import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/i18n/routing", () => ({ redirect: vi.fn() }));

import {
  callAs,
  type Caller,
} from "@/shared/lib/mcp-tools/__tests__/tool-caller-fixture";
import { prisma } from "@/shared/lib/prisma";
import {
  createOrganization,
  createUser,
  resetDatabase,
} from "@/test/integration/database";

const YESTERDAY = new Date(Date.now() - 24 * 60 * 60 * 1000);

let anna: Caller;

async function organization(name: string, ownerId: string) {
  const { id } = await createOrganization({
    name,
    createdAt: YESTERDAY,
    members: [{ userId: ownerId, role: "owner" }],
  });
  return id;
}

beforeEach(async () => {
  await resetDatabase();
  const { id: annaId } = await createUser({ email: "anna@example.com" });
  const { id: basiaId } = await createUser({ email: "basia@example.com" });
  const acme = await organization("Acme", annaId);
  const globex = await organization("Globex", basiaId);
  for (const [organizationId, title, body] of [
    [acme, "Holidays", "26 days a year"],
    [acme, "Travel", "Book trains, 100% paid"],
    [globex, "Holidays of Globex", "20 days a year"],
  ] as const) {
    await prisma.article.create({ data: { organizationId, title, body } });
  }
  anna = { userId: annaId, organizationId: acme };
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("articles.search", () => {
  it("finds a word in the title only in the organization of the connection", async () => {
    expect(await callAs(anna, "articles.search", { text: "holidays" })).toEqual(
      {
        items: [
          {
            title: "Holidays",
            body: "26 days a year",
            updatedAt: expect.any(String),
          },
        ],
        hasMore: false,
      },
    );
  });

  it("finds a word in the text and reads % as a plain character", async () => {
    expect(
      await callAs(anna, "articles.search", { text: "100%" }),
    ).toMatchObject({ items: [{ title: "Travel" }] });
    expect(
      await callAs(anna, "articles.search", { text: "2%days" }),
    ).toMatchObject({ items: [] });
  });
});
