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

import { GET } from "@/app/api/uploads/[id]/route";
import { POST } from "@/app/api/uploads/raw/route";
import { deleteUploadCommand } from "@/features/uploads/services/commands/upload-commands";
import { prisma } from "@/shared/lib/prisma";
import { keepUntilTestEnds } from "@/test/keep-until-test-ends";
import {
  createWorld,
  PDF,
  saveDocument,
  signInAs,
  signOut,
  storedUploadIds,
  storeFile,
  type World,
} from "./documents-fixture";

let world: World;

beforeEach(async () => {
  world = await createWorld();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("deleting only the file", () => {
  beforeEach(async () => {
    await signInAs(world.carol, world.acme);
  });

  it("is refused while the file belongs to a document", async () => {
    const { uploadId } = await saveDocument(world, {
      by: world.carol,
      organizationId: world.acme,
      title: "Logo",
      kind: "FROM_CUSTOMER",
      date: "2027-01-20",
    });

    expect(await deleteUploadCommand({ id: uploadId })).toEqual({
      success: false,
      code: "documents.file-in-use",
      error: "This file belongs to a document. Delete the document instead",
    });
    expect(await storedUploadIds()).toEqual([uploadId]);
    expect(world.storage.keys()).toHaveLength(1);
  });

  it("works for an own file without a document", async () => {
    const uploadId = await storeFile(world, {
      by: world.carol,
      organizationId: world.acme,
    });

    expect(await deleteUploadCommand({ id: uploadId })).toMatchObject({
      success: true,
    });
    expect(await storedUploadIds()).toEqual([]);
    expect(world.storage.keys()).toEqual([]);
  });
});

describe("downloading the file of a customer", () => {
  let uploadId: string;

  function download(): Promise<Response> {
    return GET(new Request(`http://localhost/api/uploads/${uploadId}`), {
      params: Promise.resolve({ id: uploadId }),
    });
  }

  beforeEach(async () => {
    await signInAs(world.anna, world.acme);
    const response = await POST(
      keepUntilTestEnds(
        new Request(
          "http://localhost/api/uploads/raw?purpose=customer-document",
          {
            method: "POST",
            body: PDF,
            headers: {
              "content-type": "application/octet-stream",
              "content-length": String(PDF.byteLength),
              "x-file-name": "offer.pdf",
            },
          },
        ),
      ),
    );
    ({ id: uploadId } = (await response.json()) as { id: string });
  });

  it("gives the bytes to a member of the organization", async () => {
    await signInAs(world.carol, world.acme);

    const response = await download();

    expect(response.status).toBe(200);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PDF);
  });

  it("answers 404 to a member of another organization", async () => {
    await signInAs(world.dan, world.globex);

    expect((await download()).status).toBe(404);
  });

  it("answers 404 to a visitor without a session", async () => {
    signOut();

    expect((await download()).status).toBe(404);
  });
});
