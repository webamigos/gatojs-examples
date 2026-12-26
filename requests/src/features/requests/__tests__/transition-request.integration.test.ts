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
import { transitionRequestCommand } from "../services/commands/transition-request-command";
import {
  auditedActions,
  createdId,
  createWorld,
  historyOf,
  savedRequests,
  signInAs,
  signOut,
  type World,
} from "./requests-fixture";

const DENIED = {
  success: false,
  code: "core.denied",
  error: "You do not have permission",
};

const REASON_REQUIRED = {
  success: false,
  code: "workflows.reason-required",
  error: "Enter a reason",
};

let world: World;
let requestId: string;

function approve(recordId: string) {
  return transitionRequestCommand({
    recordId,
    transition: "approve",
    from: "PENDING",
  });
}

function reject(recordId: string, reason?: string) {
  return transitionRequestCommand({
    recordId,
    transition: "reject",
    from: "PENDING",
    reason,
  });
}

function reopen(recordId: string, from: string, reason?: string) {
  return transitionRequestCommand({
    recordId,
    transition: "reopen",
    from,
    reason,
  });
}

async function expectStillWaiting(): Promise<void> {
  expect(await savedRequests(world.acme)).toMatchObject([
    { status: "PENDING" },
  ]);
  expect(await historyOf(requestId)).toMatchObject([
    { transition: null, toStatus: "PENDING" },
  ]);
}

beforeEach(async () => {
  world = await createWorld();
  await signInAs(world.basia, world.acme);
  requestId = await createdId("Desk");
  await signInAs(world.anna, world.acme);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("approving a request", () => {
  it("lets an admin approve the request of another person", async () => {
    expect(await approve(requestId)).toEqual({
      success: true,
      data: {
        workflow: "requests.request",
        recordId: requestId,
        statusChangeId: expect.any(String),
        transition: "approve",
        from: "PENDING",
        to: "APPROVED",
      },
    });

    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "APPROVED" },
    ]);
    expect(await historyOf(requestId)).toEqual([
      {
        transition: null,
        fromStatus: null,
        toStatus: "PENDING",
        reason: null,
        actorUserId: world.basia,
      },
      {
        transition: "approve",
        fromStatus: "PENDING",
        toStatus: "APPROVED",
        reason: null,
        actorUserId: world.anna,
      },
    ]);
    expect(await auditedActions(world.acme)).toEqual([
      "request.created",
      "workflow.status_changed",
    ]);
  });

  it("refuses the second approval of the same request", async () => {
    await approve(requestId);

    expect(await approve(requestId)).toMatchObject({
      success: false,
      code: "workflows.status-changed",
    });
    expect(await historyOf(requestId)).toMatchObject([
      { transition: null },
      { transition: "approve" },
    ]);
  });

  it("refuses a member", async () => {
    await signInAs(world.basia, world.acme);

    expect(await approve(requestId)).toEqual(DENIED);
    await expectStillWaiting();
  });

  it("refuses the author, even an admin", async () => {
    const ownRequestId = await createdId("Lamp");

    expect(await approve(ownRequestId)).toEqual({
      success: false,
      code: "requests.own-request",
      error: "You cannot approve your own request",
    });
    expect(await savedRequests(world.acme)).toMatchObject([
      { title: "Desk", status: "PENDING" },
      { title: "Lamp", status: "PENDING" },
    ]);
    expect(await historyOf(ownRequestId)).toMatchObject([{ transition: null }]);
  });

  it("does not find a request of another organization", async () => {
    await signInAs(world.celina, world.globex);

    expect(await approve(requestId)).toMatchObject({
      success: false,
      code: "workflows.record-not-found",
    });
    await expectStillWaiting();
  });

  it("refuses an id that is not a request id", async () => {
    expect(await approve("1")).toMatchObject({ success: false });
    await expectStillWaiting();
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    signOut();

    await expect(approve(requestId)).rejects.toMatchObject({
      digest: "NEXT_REDIRECT;replace;/sign-in;307;",
    });
    await expectStillWaiting();
  });
});

describe("rejecting a request", () => {
  it("saves the reason without the spaces around it", async () => {
    expect(await reject(requestId, " Too expensive ")).toMatchObject({
      success: true,
      data: { from: "PENDING", to: "REJECTED" },
    });

    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "REJECTED" },
    ]);
    expect(await historyOf(requestId)).toMatchObject([
      { transition: null },
      {
        transition: "reject",
        reason: "Too expensive",
        actorUserId: world.anna,
      },
    ]);
  });

  it.each([undefined, "   "])("refuses the reason %j", async (reason) => {
    expect(await reject(requestId, reason)).toEqual(REASON_REQUIRED);
    await expectStillWaiting();
  });

  it("refuses a member", async () => {
    await signInAs(world.basia, world.acme);

    expect(await reject(requestId, "Too expensive")).toEqual(DENIED);
    await expectStillWaiting();
  });
});

describe("reopening a request", () => {
  it("makes an approved request wait again and keeps the history", async () => {
    await approve(requestId);

    expect(await reopen(requestId, "APPROVED", "Wrong amount")).toMatchObject({
      success: true,
      data: { to: "PENDING" },
    });

    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "PENDING" },
    ]);
    expect(await historyOf(requestId)).toMatchObject([
      { transition: null, toStatus: "PENDING" },
      { transition: "approve", toStatus: "APPROVED" },
      { transition: "reopen", toStatus: "PENDING", reason: "Wrong amount" },
    ]);
  });

  it("makes a rejected request wait again and keeps the history", async () => {
    await reject(requestId, "Too expensive");

    expect(await reopen(requestId, "REJECTED", "New budget")).toMatchObject({
      success: true,
      data: { to: "PENDING" },
    });

    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "PENDING" },
    ]);
    expect(await historyOf(requestId)).toMatchObject([
      { transition: null, toStatus: "PENDING" },
      { transition: "reject", toStatus: "REJECTED", reason: "Too expensive" },
      { transition: "reopen", toStatus: "PENDING", reason: "New budget" },
    ]);
  });

  it("needs a reason", async () => {
    await approve(requestId);

    expect(await reopen(requestId, "APPROVED")).toEqual(REASON_REQUIRED);
    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "APPROVED" },
    ]);
  });

  it("refuses a member", async () => {
    await approve(requestId);
    await signInAs(world.basia, world.acme);

    expect(await reopen(requestId, "APPROVED", "Wrong amount")).toEqual(DENIED);
    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "APPROVED" },
    ]);
  });

  it("refuses a request that still waits", async () => {
    expect(await reopen(requestId, "PENDING", "Wrong amount")).toMatchObject({
      success: false,
      code: "workflows.transition-not-allowed",
    });
    await expectStillWaiting();
  });
});
