import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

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
import { sendDocumentCommand } from "../services/commands/send-document-command";
import {
  auditedDocumentActions,
  createWorld,
  savedDocuments,
  sentDocumentEvents,
  signInAs,
  signOut,
  storeFile,
  TO_SIGN_IN,
  type World,
} from "./documents-fixture";

let world: World;
let uploadId: string;

beforeEach(async () => {
  world = await createWorld();
  await signInAs(world.carol, world.acme);
  uploadId = await storeFile(world, {
    by: world.carol,
    organizationId: world.acme,
    fileName: "logo.pdf",
  });
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("sending a file to the company", () => {
  it("saves a document from the customer, whatever kind the input names", async () => {
    const result = await sendDocumentCommand({
      title: "Logo",
      uploadId,
      kind: "INVOICE",
    });

    expect(result).toEqual({
      success: true,
      data: { id: expect.any(String) },
    });
    expect(await savedDocuments()).toEqual([
      {
        id: result.data?.id,
        organizationId: world.acme,
        createdById: world.carol,
        uploadId,
        fileName: "logo.pdf",
        title: "Logo",
        kind: "FROM_CUSTOMER",
        date: expect.any(Date),
      },
    ]);
  });

  it.each([
    ["Europe/Warsaw", "2027-01-21T00:00:00.000Z"],
    ["America/New_York", "2027-01-20T00:00:00.000Z"],
  ])("takes the day of an organization in %s", async (timezone, day) => {
    await prisma.organization.update({
      where: { id: world.acme },
      data: { timezone },
    });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-20T23:30:00.000Z"));

    await sendDocumentCommand({ title: "Logo", uploadId });

    expect(await savedDocuments()).toMatchObject([{ date: new Date(day) }]);
  });

  it("writes one audit entry and sends one event", async () => {
    const { data } = await sendDocumentCommand({ title: "Logo", uploadId });

    expect(await auditedDocumentActions(world.acme)).toEqual([
      { action: "document.added", userId: world.carol, entityId: data?.id },
    ]);
    expect(await sentDocumentEvents(world.acme)).toEqual([
      {
        type: "documents.added",
        data: { documentId: data?.id, kind: "FROM_CUSTOMER" },
      },
    ]);
  });

  it("refuses the staff of the company", async () => {
    await signInAs(world.anna, world.acme);
    const fileOfAnna = await storeFile(world, {
      by: world.anna,
      organizationId: world.acme,
    });

    expect(
      await sendDocumentCommand({ title: "Logo", uploadId: fileOfAnna }),
    ).toMatchObject({
      success: false,
      code: "documents.only-customers-send",
    });
    expect(await savedDocuments()).toEqual([]);
  });

  it("does not find a file of another customer", async () => {
    const fileOfDan = await storeFile(world, {
      by: world.dan,
      organizationId: world.globex,
    });

    expect(
      await sendDocumentCommand({ title: "Logo", uploadId: fileOfDan }),
    ).toMatchObject({ success: false, code: "documents.file-missing" });
    expect(await savedDocuments()).toEqual([]);
  });

  it("refuses an empty title", async () => {
    expect(await sendDocumentCommand({ title: " ", uploadId })).toMatchObject({
      success: false,
      code: "documents.invalid",
    });
    expect(await savedDocuments()).toEqual([]);
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    signOut();

    await expect(
      sendDocumentCommand({ title: "Logo", uploadId }),
    ).rejects.toMatchObject(TO_SIGN_IN);
    expect(await savedDocuments()).toEqual([]);
  });
});
