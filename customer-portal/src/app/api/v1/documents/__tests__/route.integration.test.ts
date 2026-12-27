import { createHmac } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  createWorld,
  saveDocument,
  type World,
} from "@/features/documents/__tests__/documents-fixture";
import { flushCallLog } from "@/shared/lib/call-log";
import { prisma } from "@/shared/lib/prisma";
import { GET } from "../route";

const KEY = "gato_project_live_documentsAcme01";
const KEY_WITHOUT_SCOPE = "gato_project_live_documentsAcme02";

let world: World;
let invoiceId: string;
let offerId: string;

async function saveKey(plaintext: string, scopes: string[]): Promise<void> {
  await prisma.apiKey.create({
    data: {
      organizationId: world.acme,
      name: "ERP",
      displayPrefix: "gato_project_live_",
      hashedKey: createHmac("sha256", process.env.API_KEY_PEPPER ?? "")
        .update(plaintext)
        .digest("hex"),
      scopes,
    },
  });
}

function call(query = "", key: string | null = KEY): Promise<Response> {
  return GET(
    new Request(`http://localhost/api/v1/documents${query}`, {
      headers: key === null ? {} : { authorization: `Bearer ${key}` },
    }),
  );
}

beforeEach(async () => {
  await flushCallLog();
  world = await createWorld();
  ({ id: invoiceId } = await saveDocument(world, {
    by: world.anna,
    organizationId: world.acme,
    title: "Invoice 7",
    kind: "INVOICE",
    date: "2027-01-25",
    fileName: "invoice.pdf",
    createdAt: "2027-01-25T09:00:00.000Z",
  }));
  ({ id: offerId } = await saveDocument(world, {
    by: world.anna,
    organizationId: world.acme,
    title: "Offer 1",
    kind: "OFFER",
    date: "2027-01-20",
    fileName: "offer.pdf",
    createdAt: "2027-01-26T09:00:00.000Z",
  }));
  await saveDocument(world, {
    by: world.anna,
    organizationId: world.globex,
    title: "Offer 9",
    kind: "OFFER",
    date: "2027-01-22",
  });
  await saveKey(KEY, ["documents:read"]);
  await saveKey(KEY_WITHOUT_SCOPE, ["organization:read"]);
});

afterAll(async () => {
  await flushCallLog();
  await prisma.$disconnect();
});

describe("GET /api/v1/documents", () => {
  it("gives the documents of the organization of the key, the newest date first", async () => {
    const response = await call();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      items: [
        {
          id: invoiceId,
          title: "Invoice 7",
          kind: "INVOICE",
          date: "2027-01-25",
          fileName: "invoice.pdf",
          createdAt: "2027-01-25T09:00:00.000Z",
        },
        {
          id: offerId,
          title: "Offer 1",
          kind: "OFFER",
          date: "2027-01-20",
          fileName: "offer.pdf",
          createdAt: "2027-01-26T09:00:00.000Z",
        },
      ],
      hasMore: false,
    });
  });

  it("refuses a key without the scope documents:read", async () => {
    expect((await call("", KEY_WITHOUT_SCOPE)).status).toBe(403);
  });

  it("refuses a call without a key", async () => {
    expect((await call("", null)).status).toBe(401);
  });

  it("gives one part of the list at a time", async () => {
    const first = await call("?limit=1");
    const second = await call("?limit=1&offset=1");

    expect(await first.json()).toMatchObject({
      items: [{ title: "Invoice 7" }],
      hasMore: true,
    });
    expect(await second.json()).toMatchObject({
      items: [{ title: "Offer 1" }],
      hasMore: false,
    });
  });

  it.each(["?limit=0", "?limit=101", "?limit=abc", "?offset=-1"])(
    "refuses %s",
    async (query) => {
      const response = await call(query);

      expect(response.status).toBe(422);
      expect(await response.json()).toEqual({ error: "invalid_input" });
    },
  );
});
