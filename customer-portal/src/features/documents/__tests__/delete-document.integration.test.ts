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
import { deleteDocumentCommand } from "../services/commands/delete-document-command";
import {
  auditedDocumentActions,
  createWorld,
  savedDocuments,
  saveDocument,
  sentDocumentEvents,
  signInAs,
  signOut,
  storedUploadIds,
  TO_SIGN_IN,
  type World,
} from "./documents-fixture";

let world: World;
let logo: { id: string; uploadId: string };
let offer: { id: string; uploadId: string };

beforeEach(async () => {
  world = await createWorld();
  logo = await saveDocument(world, {
    by: world.carol,
    organizationId: world.acme,
    title: "Logo",
    kind: "FROM_CUSTOMER",
    date: "2027-01-20",
  });
  offer = await saveDocument(world, {
    by: world.anna,
    organizationId: world.acme,
    title: "Offer 1",
    kind: "OFFER",
    date: "2027-01-20",
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function expectNothingDeleted(): Promise<void> {
  expect(await savedDocuments()).toMatchObject([
    { title: "Logo" },
    { title: "Offer 1" },
  ]);
  expect(await storedUploadIds()).toEqual([logo.uploadId, offer.uploadId]);
  expect(world.storage.keys()).toHaveLength(2);
}

describe("deleting a document", () => {
  it("removes the document, the upload and the stored file, and nothing else", async () => {
    await signInAs(world.anna, world.acme);

    expect(await deleteDocumentCommand({ id: logo.id })).toMatchObject({
      success: true,
    });

    expect(await savedDocuments()).toMatchObject([{ title: "Offer 1" }]);
    expect(await storedUploadIds()).toEqual([offer.uploadId]);
    expect(world.storage.keys()).toEqual([
      `orgs/${world.acme}/customer-document/${offer.uploadId}.pdf`,
    ]);
  });

  it("writes one audit entry and sends one event", async () => {
    await signInAs(world.anna, world.acme);

    await deleteDocumentCommand({ id: logo.id });

    expect(await auditedDocumentActions(world.acme)).toEqual([
      { action: "document.deleted", userId: world.anna, entityId: logo.id },
    ]);
    expect(await sentDocumentEvents(world.acme)).toEqual([
      { type: "documents.deleted", data: { documentId: logo.id } },
    ]);
  });

  it("refuses a member, even the one who sent the file", async () => {
    await signInAs(world.carol, world.acme);

    expect(await deleteDocumentCommand({ id: logo.id })).toEqual({
      success: false,
      code: "core.denied",
      error: "You do not have permission",
    });
    await expectNothingDeleted();
  });

  it("does not find a document of an organization that is not active", async () => {
    await signInAs(world.anna, world.globex);

    expect(await deleteDocumentCommand({ id: offer.id })).toMatchObject({
      success: false,
      code: "documents.not-found",
    });
    await expectNothingDeleted();
  });

  it("refuses an id that is not a uuid", async () => {
    await signInAs(world.anna, world.acme);

    expect(await deleteDocumentCommand({ id: "1" })).toMatchObject({
      success: false,
      code: "documents.invalid",
    });
    await expectNothingDeleted();
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    signOut();

    await expect(deleteDocumentCommand({ id: offer.id })).rejects.toMatchObject(
      TO_SIGN_IN,
    );
    await expectNothingDeleted();
  });
});
