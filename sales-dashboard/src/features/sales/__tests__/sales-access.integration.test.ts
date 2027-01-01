import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock(
  "next-intl/server",
  async () => (await import("./next-fixture")).englishLocale,
);
vi.mock(
  "@/i18n/routing",
  async () => (await import("./next-fixture")).routingThatRedirects,
);

import { prisma } from "@/shared/lib/prisma";
import type { SalesOverview } from "../contracts/sales.types";
import { getSalesOverviewQuery } from "../services/queries/get-sales-overview-query";
import {
  addSales,
  createWorld,
  signInAs,
  signOut,
  type World,
} from "./sales-fixture";

const TWO_DAYS = { from: "2026-03-10", to: "2026-03-11" };

const NOTHING: SalesOverview = {
  branches: [],
  branch: null,
  step: "day",
  days: ["2026-03-10", "2026-03-11"],
  revenue: { value: "0.00", previous: null, trend: [0, 0] },
  orders: { value: 0, previous: null, trend: [0, 0] },
  averageOrder: { value: null, previous: null, trend: [null, null] },
  series: [],
  bestBranches: [],
  bestProducts: [],
};

let world: World;

function onlyHarbour(): SalesOverview {
  return {
    branches: [world.harbour],
    branch: null,
    step: "day",
    days: ["2026-03-10", "2026-03-11"],
    revenue: { value: "100.00", previous: "30.00", trend: ["100.00", 0] },
    orders: { value: 1, previous: 1, trend: [1, 0] },
    averageOrder: {
      value: "100.00",
      previous: "30.00",
      trend: ["100.00", null],
    },
    series: [
      {
        key: world.harbour.id,
        label: "Harbour",
        color: 1,
        values: ["100.00", 0],
      },
    ],
    bestBranches: [
      { id: world.harbour.id, name: "Harbour", revenue: "100.00" },
    ],
    bestProducts: [{ product: "Coffee", revenue: "100.00" }],
  };
}

beforeEach(async () => {
  world = await createWorld();
  await addSales(world.acme, [
    { branch: world.harbour, soldOn: "2026-03-08", total: "30.00" },
    { branch: world.harbour, soldOn: "2026-03-10", total: "100.00" },
    { branch: world.oldMill, soldOn: "2026-03-08", total: "5.00" },
    { branch: world.oldMill, soldOn: "2026-03-10", total: "20.00" },
    { branch: world.riverside, soldOn: "2026-03-11", total: "3.00" },
  ]);
  await addSales(world.globex, [
    { branch: world.globexHarbour, soldOn: "2026-03-10", total: "7000.00" },
  ]);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("two organizations", () => {
  it("never mix, also with a branch and a product of the same name", async () => {
    await signInAs(world.celina, world.globex);

    expect(
      await getSalesOverviewQuery({ period: TWO_DAYS, branchId: undefined }),
    ).toEqual({
      branches: [world.globexHarbour],
      branch: null,
      step: "day",
      days: ["2026-03-10", "2026-03-11"],
      revenue: { value: "7000.00", previous: null, trend: ["7000.00", 0] },
      orders: { value: 1, previous: null, trend: [1, 0] },
      averageOrder: {
        value: "7000.00",
        previous: null,
        trend: ["7000.00", null],
      },
      series: [
        {
          key: world.globexHarbour.id,
          label: "Harbour",
          color: 1,
          values: ["7000.00", 0],
        },
      ],
      bestBranches: [
        { id: world.globexHarbour.id, name: "Harbour", revenue: "7000.00" },
      ],
      bestProducts: [{ product: "Coffee", revenue: "7000.00" }],
    });
  });

  it("give an owner the own numbers for a branch of the other one", async () => {
    await signInAs(world.olga, world.acme);

    expect(
      await getSalesOverviewQuery({
        period: TWO_DAYS,
        branchId: world.globexHarbour.id,
      }),
    ).toMatchObject({
      branches: [world.harbour, world.oldMill, world.riverside],
      branch: null,
      revenue: { value: "123.00", previous: "35.00" },
      bestProducts: [{ product: "Coffee", revenue: "123.00" }],
    });
  });
});

describe("who sees which branches", () => {
  it.each(["olga", "adam"] as const)(
    "shows every branch to %s, an owner or an admin",
    async (name) => {
      await signInAs(world[name], world.acme);

      expect(
        await getSalesOverviewQuery({ period: TWO_DAYS, branchId: undefined }),
      ).toMatchObject({
        branches: [world.harbour, world.oldMill, world.riverside],
        revenue: { value: "123.00" },
        orders: { value: 3 },
      });
    },
  );

  it("shows a manager only the own branch", async () => {
    await signInAs(world.maja, world.acme);

    expect(
      await getSalesOverviewQuery({ period: TWO_DAYS, branchId: undefined }),
    ).toEqual(onlyHarbour());
  });

  it("ignores a branch that the manager does not manage", async () => {
    await signInAs(world.maja, world.acme);

    expect(
      await getSalesOverviewQuery({
        period: TWO_DAYS,
        branchId: world.oldMill.id,
      }),
    ).toEqual(onlyHarbour());
  });

  it("shows both branches to a manager of two", async () => {
    await signInAs(world.marek, world.acme);

    expect(
      await getSalesOverviewQuery({ period: TWO_DAYS, branchId: undefined }),
    ).toMatchObject({
      branches: [world.oldMill, world.riverside],
      revenue: { value: "23.00", previous: "5.00", trend: ["20.00", "3.00"] },
      orders: { value: 2 },
      bestBranches: [{ name: "Old Mill" }, { name: "Riverside" }],
    });
  });

  it("shows nothing to a member without a branch, also for a branch id", async () => {
    await signInAs(world.nina, world.acme);

    expect(
      await getSalesOverviewQuery({ period: TWO_DAYS, branchId: undefined }),
    ).toEqual(NOTHING);
    expect(
      await getSalesOverviewQuery({
        period: TWO_DAYS,
        branchId: world.harbour.id,
      }),
    ).toEqual(NOTHING);
  });

  it("shows a manager nothing in an organization where they have no branch", async () => {
    await signInAs(world.maja, world.globex);

    expect(
      await getSalesOverviewQuery({ period: TWO_DAYS, branchId: undefined }),
    ).toEqual(NOTHING);
  });

  it("sends a visitor without a session to the sign-in page", async () => {
    signOut();

    await expect(
      getSalesOverviewQuery({ period: TWO_DAYS, branchId: undefined }),
    ).rejects.toMatchObject({ digest: "NEXT_REDIRECT;replace;/sign-in;307;" });
  });
});
