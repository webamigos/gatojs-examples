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

import { getOrgContext } from "@/shared/lib/auth/org-context";
import { prisma } from "@/shared/lib/prisma";
import { transitionRequestCommand } from "../services/commands/transition-request-command";
import { getRequestQuery } from "../services/queries/get-request-query";
import { listRequestsQuery } from "../services/queries/list-requests-query";
import { requestRows } from "../services/request-rows";
import {
  approvalRoundFor,
  createdId,
  createWorld,
  signInAs,
  signOut,
  type World,
} from "./requests-fixture";

let world: World;

async function rowsOnTheList() {
  const { items } = await listRequestsQuery({});
  return requestRows(await getOrgContext(), items);
}

beforeEach(async () => {
  world = await createWorld();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("reading one request", () => {
  let requestId: string;

  beforeEach(async () => {
    await signInAs(world.basia, world.acme);
    requestId = await createdId("Desk", "349.90");
  });

  it("returns the request with the name of its author", async () => {
    expect(await getRequestQuery(requestId)).toMatchObject({
      id: requestId,
      organizationId: world.acme,
      title: "Desk",
      amountCents: 34990,
      status: "PENDING",
      createdById: world.basia,
      createdBy: { name: "basia" },
    });
  });

  it("returns null for a request of another organization", async () => {
    await signInAs(world.celina, world.globex);

    expect(await getRequestQuery(requestId)).toBeNull();
  });

  it("returns null for an id that is not a request id", async () => {
    expect(await getRequestQuery("1")).toBeNull();
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    signOut();

    await expect(getRequestQuery(requestId)).rejects.toMatchObject({
      digest: "NEXT_REDIRECT;replace;/sign-in;307;",
    });
  });
});

describe("the rows of the list", () => {
  it("offer an admin to approve or reject a waiting request", async () => {
    await signInAs(world.basia, world.acme);
    const requestId = await createdId("Desk", "349.90");
    await signInAs(world.anna, world.acme);

    expect(await rowsOnTheList()).toMatchObject([
      {
        id: requestId,
        title: "Desk",
        amountCents: 34990,
        authorName: "basia",
        status: "PENDING",
        statusView: { label: "Waiting", badge: "warning" },
        transitions: [
          { name: "approve", label: "Approve", reason: null },
          { name: "reject", label: "Reject", reason: "required" },
        ],
      },
    ]);
  });

  it("offer a member no transitions", async () => {
    await signInAs(world.basia, world.acme);
    await createdId("Desk");

    expect(await rowsOnTheList()).toMatchObject([{ transitions: [] }]);
  });

  it("do not offer an admin to approve an own request", async () => {
    await signInAs(world.anna, world.acme);
    await createdId("Desk");

    expect(await rowsOnTheList()).toMatchObject([
      { transitions: [{ name: "reject" }] },
    ]);
  });

  it("offer an admin to reopen an approved request", async () => {
    await signInAs(world.basia, world.acme);
    const requestId = await createdId("Desk");
    await signInAs(world.anna, world.acme);
    await transitionRequestCommand({
      recordId: requestId,
      transition: "approve",
      from: "PENDING",
      round: await approvalRoundFor(requestId),
    });

    expect(await rowsOnTheList()).toMatchObject([
      {
        statusView: { label: "Approved" },
        transitions: [{ name: "reopen", label: "Reopen", reason: "required" }],
      },
    ]);
  });
});

describe("the rows of the list with two approvals", () => {
  let largeId: string;

  beforeEach(async () => {
    await signInAs(world.basia, world.acme);
    largeId = await createdId("Server", "5000");
    await signInAs(world.anna, world.acme);
    await transitionRequestCommand({
      recordId: largeId,
      transition: "approve",
      from: "PENDING",
      round: await approvalRoundFor(largeId),
    });
  });

  it("show the accountant that one of two approvals is given", async () => {
    await signInAs(world.erik, world.acme);

    const [row] = await rowsOnTheList();

    expect(row).toMatchObject({
      id: largeId,
      status: "PENDING",
      approvalNote: "1 of 2",
    });
    expect(row?.transitions).toMatchObject([
      { name: "approve", approval: { given: 1, needed: 2 } },
      { name: "reject" },
    ]);
  });

  it("do not offer the admin who approved to approve again", async () => {
    const [row] = await rowsOnTheList();

    expect(row?.transitions.map(({ name }) => name)).toEqual(["reject"]);
    expect(row?.approvalNote).toBe("1 of 2");
  });

  it("have no approval note for a request that one approval is enough for", async () => {
    await signInAs(world.basia, world.acme);
    const smallId = await createdId("Desk", "120");
    await signInAs(world.anna, world.acme);

    const rows = await rowsOnTheList();

    expect(rows.find(({ id }) => id === smallId)).toMatchObject({
      status: "PENDING",
      transitions: [
        { name: "approve", approval: { given: 0, needed: 1 } },
        { name: "reject" },
      ],
    });
    expect(rows.find(({ id }) => id === smallId)?.approvalNote).toBeUndefined();
  });
});
