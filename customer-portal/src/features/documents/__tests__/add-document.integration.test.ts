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
import { addDocumentCommand } from "../services/commands/add-document-command";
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

const UNKNOWN_ID = "0190a000-0000-7000-8000-00000000d001";

let world: World;
let uploadId: string;

function offer(overrides: Record<string, unknown> = {}) {
  return {
    title: "Offer 1",
    kind: "OFFER",
    date: "2027-01-20",
    uploadId,
    ...overrides,
  };
}

beforeEach(async () => {
  world = await createWorld();
  await signInAs(world.anna, world.acme);
  uploadId = await storeFile(world, {
    by: world.anna,
    organizationId: world.acme,
    fileName: "offer.pdf",
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("adding a document", () => {
  it("saves it in the active organization with the name of the stored file", async () => {
    const result = await addDocumentCommand(offer({ title: " Offer 1 " }));

    expect(result).toEqual({
      success: true,
      data: { id: expect.any(String) },
    });
    expect(await savedDocuments()).toEqual([
      {
        id: result.data?.id,
        organizationId: world.acme,
        createdById: world.anna,
        uploadId,
        fileName: "offer.pdf",
        title: "Offer 1",
        kind: "OFFER",
        date: new Date("2027-01-20T00:00:00.000Z"),
      },
    ]);
  });

  it("writes one audit entry and sends one event", async () => {
    const { data } = await addDocumentCommand(offer());

    expect(await auditedDocumentActions(world.acme)).toEqual([
      { action: "document.added", userId: world.anna, entityId: data?.id },
    ]);
    expect(await sentDocumentEvents(world.acme)).toEqual([
      {
        type: "documents.added",
        data: { documentId: data?.id, kind: "OFFER" },
      },
    ]);
  });

  it("refuses a member, even with an own file", async () => {
    await signInAs(world.carol, world.acme);
    const ownFile = await storeFile(world, {
      by: world.carol,
      organizationId: world.acme,
    });

    expect(await addDocumentCommand(offer({ uploadId: ownFile }))).toEqual({
      success: false,
      code: "core.denied",
      error: "You do not have permission",
    });
    expect(await savedDocuments()).toEqual([]);
  });

  it.each([
    ["the kind of a file from the customer", { kind: "FROM_CUSTOMER" }],
    ["an empty title", { title: "" }],
    ["a title of 201 characters", { title: "a".repeat(201) }],
    ["a day that does not exist", { date: "2027-02-30" }],
    ["a file id that is not a uuid", { uploadId: "1" }],
  ])("refuses %s", async (_name, wrong) => {
    expect(await addDocumentCommand(offer(wrong))).toMatchObject({
      success: false,
      code: "documents.invalid",
    });
    expect(await savedDocuments()).toEqual([]);
  });

  it("accepts a title of 200 characters", async () => {
    expect(
      await addDocumentCommand(offer({ title: "a".repeat(200) })),
    ).toMatchObject({ success: true });
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    signOut();

    await expect(addDocumentCommand(offer())).rejects.toMatchObject(TO_SIGN_IN);
    expect(await savedDocuments()).toEqual([]);
  });
});

describe("the file of an added document", () => {
  async function expectMissing(id: string): Promise<void> {
    expect(await addDocumentCommand(offer({ uploadId: id }))).toMatchObject({
      success: false,
      code: "documents.file-missing",
    });
    expect(await savedDocuments()).toEqual([]);
  }

  it("cannot be the file of another person", async () => {
    await expectMissing(
      await storeFile(world, { by: world.carol, organizationId: world.acme }),
    );
  });

  it("cannot be an own file from another organization", async () => {
    await expectMissing(
      await storeFile(world, { by: world.anna, organizationId: world.globex }),
    );
  });

  it("cannot be a file stored for another purpose", async () => {
    await expectMissing(
      await storeFile(world, {
        by: world.anna,
        organizationId: world.acme,
        purpose: "editor-image",
      }),
    );
  });

  it("must exist", async () => {
    await expectMissing(UNKNOWN_ID);
  });

  it("cannot belong to two documents", async () => {
    await addDocumentCommand(offer());

    expect(await addDocumentCommand(offer({ title: "Again" }))).toMatchObject({
      success: false,
      code: "documents.file-in-use",
    });
    expect(await savedDocuments()).toMatchObject([{ title: "Offer 1" }]);
  });

  it("goes to one document when the command is called twice at once", async () => {
    const results = await Promise.all([
      addDocumentCommand(offer()),
      addDocumentCommand(offer()),
    ]);

    expect(results.filter(({ success }) => success)).toHaveLength(1);
    expect(results.filter(({ success }) => !success)).toMatchObject([
      { code: "documents.file-in-use" },
    ]);
    expect(await savedDocuments()).toHaveLength(1);
  });
});

describe("adding a document in service mode", () => {
  beforeEach(async () => {
    await signInAs(world.service, world.acme, "superadmin");
    uploadId = await storeFile(world, {
      by: world.service,
      organizationId: world.acme,
    });
  });

  it("needs a confirmation", async () => {
    expect(await addDocumentCommand(offer())).toMatchObject({
      success: false,
      code: "core.service-mode-confirmation-required",
    });
    expect(await savedDocuments()).toEqual([]);
  });

  it("does not accept the confirmation of another organization", async () => {
    expect(
      await addDocumentCommand(offer(), {
        serviceModeConfirmed: true,
        organizationId: world.globex,
      }),
    ).toMatchObject({ success: false });
    expect(await savedDocuments()).toEqual([]);
  });

  it("works with the confirmation of the active organization", async () => {
    expect(
      await addDocumentCommand(offer(), {
        serviceModeConfirmed: true,
        organizationId: world.acme,
      }),
    ).toMatchObject({ success: true });
    expect(await savedDocuments()).toMatchObject([
      { organizationId: world.acme, createdById: world.service },
    ]);
  });
});
