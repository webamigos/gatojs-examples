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
import { createRequestCommand } from "../services/commands/create-request-command";
import { decideRequestCommand } from "../services/commands/decide-request-command";
import { listRequestsQuery } from "../services/queries/list-requests-query";
import {
  auditedActions,
  createWorld,
  savedRequests,
  signInAs,
  type World,
} from "./requests-fixture";

const FIRST_NUMBER = /^PR\/1\/\d{2}\/\d{4}$/;
const SECOND_NUMBER = /^PR\/2\/\d{2}\/\d{4}$/;

let world: World;

async function createdId(title: string, amount = "120"): Promise<string> {
  const result = await createRequestCommand({ title, amount });
  return result.data?.id ?? "";
}

beforeEach(async () => {
  world = await createWorld();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("creating a request", () => {
  it("lets a member save it with the next number of the organization", async () => {
    await signInAs(world.basia, world.acme);

    await createRequestCommand({ title: "Desk", amount: "349.90" });
    await createRequestCommand({ title: "Lamp", amount: "20" });

    expect(await savedRequests(world.acme)).toEqual([
      {
        number: expect.stringMatching(FIRST_NUMBER),
        title: "Desk",
        amountCents: 34990,
        status: "PENDING",
        createdById: world.basia,
      },
      {
        number: expect.stringMatching(SECOND_NUMBER),
        title: "Lamp",
        amountCents: 2000,
        status: "PENDING",
        createdById: world.basia,
      },
    ]);
    expect(await auditedActions(world.acme)).toEqual([
      "request.created",
      "request.created",
    ]);
  });

  it("counts each organization on its own", async () => {
    await signInAs(world.anna, world.acme);
    await createdId("Desk");
    await signInAs(world.celina, world.globex);
    await createdId("Chair");

    expect(await savedRequests(world.globex)).toMatchObject([
      { number: expect.stringMatching(FIRST_NUMBER), title: "Chair" },
    ]);
  });

  it("refuses a wrong amount and saves nothing", async () => {
    await signInAs(world.basia, world.acme);

    expect(
      await createRequestCommand({ title: "Desk", amount: "a lot" }),
    ).toEqual({
      success: false,
      code: "requests.invalid",
      error: "Enter a title and an amount such as 120 or 99.50",
    });
    expect(await savedRequests(world.acme)).toEqual([]);
  });
});

describe("deciding", () => {
  it("lets an admin approve a waiting request once", async () => {
    await signInAs(world.anna, world.acme);
    const requestId = await createdId("Desk");

    expect(
      await decideRequestCommand({ requestId, decision: "APPROVED" }),
    ).toEqual({ success: true });
    expect(
      await decideRequestCommand({ requestId, decision: "REJECTED" }),
    ).toMatchObject({ success: false, code: "requests.already-decided" });
    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "APPROVED" },
    ]);
    expect(await auditedActions(world.acme)).toEqual([
      "request.created",
      "request.approved",
    ]);
  });

  it("refuses a member", async () => {
    await signInAs(world.basia, world.acme);
    const requestId = await createdId("Desk");

    expect(
      await decideRequestCommand({ requestId, decision: "APPROVED" }),
    ).toMatchObject({ success: false, code: "core.denied" });
    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "PENDING" },
    ]);
  });

  it("does not touch a request of another organization", async () => {
    await signInAs(world.basia, world.acme);
    const requestId = await createdId("Desk");
    await signInAs(world.celina, world.globex);

    expect(
      await decideRequestCommand({ requestId, decision: "APPROVED" }),
    ).toMatchObject({ success: false, code: "requests.already-decided" });
    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "PENDING" },
    ]);
  });
});

describe("the list", () => {
  beforeEach(async () => {
    await signInAs(world.celina, world.globex);
    await createdId("Desk of Globex");
    await signInAs(world.basia, world.acme);
    await createdId("Desk", "300");
    await createdId("Lamp", "20");
  });

  it("shows only the active organization, the newest first", async () => {
    const { items, totalItems } = await listRequestsQuery({});

    expect(items.map(({ title }) => title)).toEqual(["Lamp", "Desk"]);
    expect(totalItems).toBe(2);
  });

  it("searches by title and by number", async () => {
    const byTitle = await listRequestsQuery({ search: "desk" });
    const byNumber = await listRequestsQuery({ search: "PR/2/" });

    expect(byTitle.items.map(({ title }) => title)).toEqual(["Desk"]);
    expect(byNumber.items.map(({ title }) => title)).toEqual(["Lamp"]);
  });

  it("sorts by amount", async () => {
    const { items } = await listRequestsQuery({
      sortBy: "amountCents",
      sortDir: "desc",
    });

    expect(items.map(({ title }) => title)).toEqual(["Desk", "Lamp"]);
  });
});
