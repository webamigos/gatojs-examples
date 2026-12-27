import type { ReactElement } from "react";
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
import type { DocumentRow } from "../contracts/document.types";
import { slots } from "../slots";
import {
  createWorld,
  saveDocument,
  signInAs,
  signOut,
  TO_SIGN_IN,
  type World,
} from "./documents-fixture";

let world: World;

async function callSlot(): Promise<ReactElement<{ documents: DocumentRow[] }>> {
  const contribution = slots.find(({ id }) => id === "documents.latest");
  const { default: component } = await contribution!.component();
  return (
    component as unknown as () => Promise<
      ReactElement<{ documents: DocumentRow[] }>
    >
  )();
}

async function latestTitles(): Promise<string[]> {
  const { props } = await callSlot();
  return props.documents.map(({ title }) => title);
}

beforeEach(async () => {
  world = await createWorld();
  await saveDocument(world, {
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
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("the latest documents of the dashboard slot", () => {
  it("is the contribution documents.latest of dashboard.sections", () => {
    expect(slots.map(({ slot, id }) => ({ slot, id }))).toEqual([
      { slot: "dashboard.sections", id: "documents.latest" },
    ]);
  });

  it("gives Carol only the documents of Acme, the newest first", async () => {
    await signInAs(world.carol, world.acme);

    expect(await latestTitles()).toEqual(["Invoice 7", "Offer 1"]);
  });

  it("gives Dan only the documents of Globex", async () => {
    await signInAs(world.dan, world.globex);

    expect(await latestTitles()).toEqual(["Offer 9"]);
  });

  it("gives nothing to a visitor without a session", async () => {
    signOut();

    await expect(callSlot()).rejects.toMatchObject(TO_SIGN_IN);
  });
});
