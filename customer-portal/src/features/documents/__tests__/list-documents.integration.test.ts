import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock(
  "next-intl/server",
  async () => (await import("./next-fixture")).englishIntl,
);
vi.mock(
  "@/i18n/routing",
  async () => (await import("./next-fixture")).routingThatRedirects,
);

import { prisma } from "@/shared/lib/prisma";
import { listDocumentsQuery } from "../services/queries/list-documents-query";
import {
  createWorld,
  saveDocument,
  signInAs,
  signOut,
  TO_SIGN_IN,
  type World,
} from "./documents-fixture";

let world: World;
let invoice: { id: string; uploadId: string };

async function titlesOf(input: unknown): Promise<string[]> {
  const { items } = await listDocumentsQuery(input);
  return items.map(({ title }) => title);
}

beforeEach(async () => {
  world = await createWorld();
  invoice = await saveDocument(world, {
    by: world.anna,
    organizationId: world.acme,
    title: "Invoice 7",
    kind: "INVOICE",
    date: "2027-01-25",
  });
  await saveDocument(world, {
    by: world.anna,
    organizationId: world.acme,
    title: "Offer 1",
    kind: "OFFER",
    date: "2027-01-20",
  });
  await saveDocument(world, {
    by: world.anna,
    organizationId: world.globex,
    title: "Offer 9",
    kind: "OFFER",
    date: "2027-01-22",
  });
  await signInAs(world.carol, world.acme);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("the list of documents", () => {
  it("shows a customer the own documents, the newest date first", async () => {
    const { items, totalItems } = await listDocumentsQuery({});

    expect(items.map(({ title }) => title)).toEqual(["Invoice 7", "Offer 1"]);
    expect(totalItems).toBe(2);
  });

  it("shows another customer only the documents of that customer", async () => {
    await signInAs(world.dan, world.globex);

    const { items, totalItems } = await listDocumentsQuery({});

    expect(items.map(({ title }) => title)).toEqual(["Offer 9"]);
    expect(totalItems).toBe(1);
  });

  it("gives a row with the person, the day and the address of the file", async () => {
    const { items } = await listDocumentsQuery({ kind: "INVOICE" });

    expect(items).toEqual([
      {
        id: invoice.id,
        title: "Invoice 7",
        kind: "INVOICE",
        date: "2027-01-25",
        addedBy: "anna",
        fileName: "file.pdf",
        fileUrl: `/api/uploads/${invoice.uploadId}`,
      },
    ]);
  });

  it("keeps a document without a person after the account was removed", async () => {
    await prisma.user.delete({ where: { id: world.anna } });

    const { items } = await listDocumentsQuery({});

    expect(items).toMatchObject([
      { title: "Invoice 7", addedBy: null },
      { title: "Offer 1", addedBy: null },
    ]);
  });

  it("searches by title in the own organization", async () => {
    const { items, totalItems } = await listDocumentsQuery({ search: "offer" });

    expect(items.map(({ title }) => title)).toEqual(["Offer 1"]);
    expect(totalItems).toBe(1);
  });

  it.each([{ kind: "CONTRACT" }, { sortBy: "organizationId" }])(
    "ignores the unknown value in %j",
    async (input) => {
      expect(await titlesOf(input)).toEqual(["Invoice 7", "Offer 1"]);
    },
  );

  it("sorts by title in both directions", async () => {
    expect(await titlesOf({ sortBy: "title", sortDir: "asc" })).toEqual([
      "Invoice 7",
      "Offer 1",
    ]);
    expect(await titlesOf({ sortBy: "title", sortDir: "desc" })).toEqual([
      "Offer 1",
      "Invoice 7",
    ]);
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    signOut();

    await expect(listDocumentsQuery({})).rejects.toMatchObject(TO_SIGN_IN);
  });
});
