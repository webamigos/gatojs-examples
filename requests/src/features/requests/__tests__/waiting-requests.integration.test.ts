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

import { getWaitingQuery } from "@/features/workflows/server";
import { prisma } from "@/shared/lib/prisma";
import { transitionRequestCommand } from "../services/commands/transition-request-command";
import {
  approvalRoundFor,
  createdId,
  createWorld,
  savedRequests,
  signInAs,
  type World,
} from "./requests-fixture";

let world: World;
let largeId: string;

async function waitingFor(userId: string, organizationId: string) {
  await signInAs(userId, organizationId);
  const { rows } = await getWaitingQuery();
  return rows;
}

beforeEach(async () => {
  world = await createWorld();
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

afterAll(async () => {
  await prisma.$disconnect();
});

describe("the waiting list of requests", () => {
  it("shows the accountant a request that waits for the finance approval", async () => {
    const [saved] = await savedRequests(world.acme);

    expect(await waitingFor(world.erik, world.acme)).toMatchObject([
      {
        workflow: "requests.request",
        recordId: largeId,
        kind: "Purchase request",
        label: `${saved?.number} · Server`,
        href: `/requests/${largeId}`,
        statusView: { label: "Waiting" },
        approvalNote: "1 of 2",
      },
    ]);
  });

  it("does not show the request to the admin who already approved it", async () => {
    expect(await waitingFor(world.anna, world.acme)).toEqual([]);
  });

  it("does not show the request to its author", async () => {
    expect(await waitingFor(world.basia, world.acme)).toEqual([]);
  });

  it("does not show an admin the request the admin wrote", async () => {
    await signInAs(world.dora, world.acme);
    const ownId = await createdId("Chair", "120");

    expect(
      (await waitingFor(world.dora, world.acme)).map(
        ({ recordId }) => recordId,
      ),
    ).not.toContain(ownId);
    expect(
      (await waitingFor(world.anna, world.acme)).map(
        ({ recordId }) => recordId,
      ),
    ).toEqual([ownId]);
  });

  it("does not show an accountant of another organization the request", async () => {
    expect(await waitingFor(world.fiona, world.globex)).toEqual([]);
  });
});
