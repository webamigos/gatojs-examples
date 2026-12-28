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
  approvalRoundFor,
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

const NOT_NEEDED = {
  success: false,
  code: "workflows.approval-not-needed",
  error: "Your approval is not needed here",
};

function approve(recordId: string, round: string | undefined) {
  return transitionRequestCommand({
    recordId,
    transition: "approve",
    from: "PENDING",
    round,
  });
}

async function approveAsSignedIn(recordId: string) {
  return approve(recordId, await approvalRoundFor(recordId));
}

async function roundReadBy(
  userId: string,
  recordId: string,
): Promise<string | undefined> {
  await signInAs(userId, world.acme);
  return approvalRoundFor(recordId);
}

async function statusOf(title: string): Promise<string | undefined> {
  const requests = await savedRequests(world.acme);
  return requests.find((request) => request.title === title)?.status;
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
    expect(await approveAsSignedIn(requestId)).toEqual({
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
    const round = await approvalRoundFor(requestId);
    await approve(requestId, round);

    expect(await approve(requestId, round)).toMatchObject({
      success: false,
      code: "workflows.status-changed",
    });
    expect(await historyOf(requestId)).toMatchObject([
      { transition: null },
      { transition: "approve" },
    ]);
  });

  it("refuses a member", async () => {
    const round = await approvalRoundFor(requestId);
    await signInAs(world.basia, world.acme);

    expect(await approve(requestId, round)).toEqual(DENIED);
    await expectStillWaiting();
  });

  it("refuses the author, even an admin", async () => {
    const ownRequestId = await createdId("Lamp");
    const round = await roundReadBy(world.dora, ownRequestId);
    await signInAs(world.anna, world.acme);

    expect(await approve(ownRequestId, round)).toEqual({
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
    const round = await approvalRoundFor(requestId);
    await signInAs(world.celina, world.globex);

    expect(await approve(requestId, round)).toMatchObject({
      success: false,
      code: "workflows.record-not-found",
    });
    await expectStillWaiting();
  });

  it("refuses an id that is not a request id", async () => {
    expect(await approve("1", await approvalRoundFor(requestId))).toMatchObject(
      { success: false },
    );
    await expectStillWaiting();
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    const round = await approvalRoundFor(requestId);
    signOut();

    await expect(approve(requestId, round)).rejects.toMatchObject({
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
    await approveAsSignedIn(requestId);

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
    await approveAsSignedIn(requestId);

    expect(await reopen(requestId, "APPROVED")).toEqual(REASON_REQUIRED);
    expect(await savedRequests(world.acme)).toMatchObject([
      { status: "APPROVED" },
    ]);
  });

  it("refuses a member", async () => {
    await approveAsSignedIn(requestId);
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

describe("approving a request of 5,000 EUR or more", () => {
  let largeId: string;

  beforeEach(async () => {
    await signInAs(world.basia, world.acme);
    largeId = await createdId("Server", "5000");
    await signInAs(world.anna, world.acme);
  });

  it("approves a request just below 5,000 EUR with the approval of an admin alone", async () => {
    await signInAs(world.basia, world.acme);
    const smallId = await createdId("Laptop", "4999.99");
    await signInAs(world.anna, world.acme);

    expect(await approveAsSignedIn(smallId)).toMatchObject({
      success: true,
      data: { transition: "approve", from: "PENDING", to: "APPROVED" },
    });
    expect(await statusOf("Laptop")).toBe("APPROVED");
  });

  it("keeps the request waiting after the department approval and approves it after the accountant's", async () => {
    expect(await approveAsSignedIn(largeId)).toMatchObject({
      success: true,
      data: { transition: "approve", from: "PENDING", to: "PENDING" },
    });
    expect(await statusOf("Server")).toBe("PENDING");

    await signInAs(world.erik, world.acme);

    expect(await approveAsSignedIn(largeId)).toMatchObject({
      success: true,
      data: { transition: "approve", from: "PENDING", to: "APPROVED" },
    });
    expect(await statusOf("Server")).toBe("APPROVED");
  });

  it("approves the request when the accountant approves first and an admin second", async () => {
    await signInAs(world.erik, world.acme);

    expect(await approveAsSignedIn(largeId)).toMatchObject({
      success: true,
      data: { from: "PENDING", to: "PENDING" },
    });
    expect(await statusOf("Server")).toBe("PENDING");

    await signInAs(world.anna, world.acme);

    expect(await approveAsSignedIn(largeId)).toMatchObject({
      success: true,
      data: { from: "PENDING", to: "APPROVED" },
    });
    expect(await statusOf("Server")).toBe("APPROVED");
  });

  it("does not let a second admin give the finance approval", async () => {
    await approveAsSignedIn(largeId);
    const round = await roundReadBy(world.erik, largeId);
    await signInAs(world.dora, world.acme);

    expect(await approve(largeId, round)).toEqual(NOT_NEEDED);
    expect(await statusOf("Server")).toBe("PENDING");
  });

  it("does not let the owner give the finance approval", async () => {
    await approveAsSignedIn(largeId);
    const round = await roundReadBy(world.erik, largeId);
    await signInAs(world.olga, world.acme);

    expect(await approve(largeId, round)).toEqual(NOT_NEEDED);
    expect(await statusOf("Server")).toBe("PENDING");
  });

  it("does not need the accountant for a request below 5,000 EUR", async () => {
    await signInAs(world.basia, world.acme);
    const smallId = await createdId("Laptop", "4999.99");
    const round = await roundReadBy(world.anna, smallId);
    await signInAs(world.erik, world.acme);

    expect(await approve(smallId, round)).toEqual(NOT_NEEDED);
    expect(await statusOf("Laptop")).toBe("PENDING");
  });

  it("refuses a member without a role", async () => {
    const round = await approvalRoundFor(largeId);
    await signInAs(world.basia, world.acme);

    expect(await approve(largeId, round)).toEqual(DENIED);
    expect(await statusOf("Server")).toBe("PENDING");
  });

  it("refuses the same admin's second approval", async () => {
    const round = await approvalRoundFor(largeId);
    await approve(largeId, round);

    expect(await approve(largeId, round)).toEqual({
      success: false,
      code: "workflows.already-approved",
      error: "You have already approved this",
    });
    expect(await statusOf("Server")).toBe("PENDING");
  });

  it("refuses an approval without the round", async () => {
    expect(await approve(largeId, undefined)).toMatchObject({
      success: false,
      code: "workflows.record-changed",
    });
    expect(await statusOf("Server")).toBe("PENDING");
  });

  it("refuses an approval without the round of a request below 5,000 EUR", async () => {
    expect(await approve(requestId, undefined)).toMatchObject({
      success: false,
      code: "workflows.record-changed",
    });
    expect(await statusOf("Desk")).toBe("PENDING");
  });

  it("does not let an accountant of another organization approve", async () => {
    await approveAsSignedIn(largeId);
    const round = await roundReadBy(world.erik, largeId);
    const historyBefore = await historyOf(largeId);
    await signInAs(world.fiona, world.globex);

    expect(await approve(largeId, round)).toMatchObject({
      success: false,
      code: "workflows.record-not-found",
    });
    expect(await statusOf("Server")).toBe("PENDING");
    expect(await historyOf(largeId)).toEqual(historyBefore);
  });

  it("lets the accountant reject the request with a reason", async () => {
    await signInAs(world.erik, world.acme);

    expect(
      await transitionRequestCommand({
        recordId: largeId,
        transition: "reject",
        from: "PENDING",
        reason: "Over the budget",
      }),
    ).toMatchObject({
      success: true,
      data: { from: "PENDING", to: "REJECTED" },
    });
    expect(await statusOf("Server")).toBe("REJECTED");
  });
});
