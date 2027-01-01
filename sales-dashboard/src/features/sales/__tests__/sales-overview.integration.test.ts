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
import { getSalesOverviewQuery } from "../services/queries/get-sales-overview-query";
import { addSales, createWorld, signInAs, type World } from "./sales-fixture";

const MARCH = { from: "2026-03-01", to: "2026-03-31" };
const THREE_DAYS = { from: "2026-03-10", to: "2026-03-12" };

let world: World;

beforeEach(async () => {
  world = await createWorld();
  await signInAs(world.olga, world.acme);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("the figures of a period", () => {
  it("count the first and the last day, not the days around them", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-02-28", total: "1.00" },
      { branch: world.harbour, soldOn: "2026-03-01", total: "100.00" },
      { branch: world.harbour, soldOn: "2026-03-31", total: "200.50" },
      { branch: world.harbour, soldOn: "2026-04-01", total: "1.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: MARCH, branchId: undefined }),
    ).toMatchObject({
      revenue: { value: "300.50" },
      orders: { value: 2 },
      averageOrder: { value: "150.25" },
    });
  });

  it.each([
    ["down", ["100.00", "100.00", "100.01"], "100.00"],
    ["up", ["100.00", "100.01", "100.01"], "100.01"],
  ])("round the average order %s to a cent", async (_, totals, average) => {
    await addSales(
      world.acme,
      totals.map((total) => ({
        branch: world.harbour,
        soldOn: "2026-03-10",
        total,
      })),
    );

    expect(
      await getSalesOverviewQuery({ period: THREE_DAYS, branchId: undefined }),
    ).toMatchObject({ averageOrder: { value: average } });
  });
});

describe("the period before", () => {
  it("is the whole of February for the whole of March", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-01-31", total: "999.00" },
      { branch: world.harbour, soldOn: "2026-02-01", total: "40.00" },
      { branch: world.harbour, soldOn: "2026-02-28", total: "60.50" },
      { branch: world.harbour, soldOn: "2026-03-01", total: "500.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: MARCH, branchId: undefined }),
    ).toMatchObject({
      revenue: { value: "500.00", previous: "100.50" },
      orders: { value: 1, previous: 2 },
      averageOrder: { value: "500.00", previous: "50.25" },
    });
  });

  it("is the same number of days just before a free range", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-03-06", total: "999.00" },
      { branch: world.harbour, soldOn: "2026-03-07", total: "10.00" },
      { branch: world.harbour, soldOn: "2026-03-09", total: "20.00" },
      { branch: world.harbour, soldOn: "2026-03-10", total: "5.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: THREE_DAYS, branchId: undefined }),
    ).toMatchObject({
      revenue: { previous: "30.00" },
      orders: { previous: 2 },
      averageOrder: { previous: "15.00" },
    });
  });

  it("has zeros and no average when only older sales exist", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-01-31", total: "80.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: MARCH, branchId: undefined }),
    ).toMatchObject({
      revenue: { previous: "0.00" },
      orders: { previous: 0 },
      averageOrder: { previous: null },
    });
  });

  it("is not compared when the first sale came after its first day", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-02-02", total: "80.00" },
      { branch: world.harbour, soldOn: "2026-03-01", total: "90.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: MARCH, branchId: undefined }),
    ).toMatchObject({
      revenue: { value: "90.00", previous: null },
      orders: { value: 1, previous: null },
      averageOrder: { value: "90.00", previous: null },
    });
  });

  it("is not compared when the chosen branch is younger than the others", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-01-10", total: "70.00" },
      { branch: world.oldMill, soldOn: "2026-02-02", total: "80.00" },
    ]);

    expect(
      await getSalesOverviewQuery({
        period: MARCH,
        branchId: world.oldMill.id,
      }),
    ).toMatchObject({
      revenue: { previous: null },
      orders: { previous: null },
      averageOrder: { previous: null },
    });
  });
});

describe("the steps of the charts", () => {
  it("are days in a short period", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-03-10", total: "100.00" },
      { branch: world.oldMill, soldOn: "2026-03-10", total: "50.50" },
      { branch: world.harbour, soldOn: "2026-03-12", total: "20.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: THREE_DAYS, branchId: undefined }),
    ).toMatchObject({
      step: "day",
      days: ["2026-03-10", "2026-03-11", "2026-03-12"],
      revenue: { trend: ["150.50", 0, "20.00"] },
      orders: { trend: [2, 0, 1] },
      averageOrder: { trend: ["75.25", null, "20.00"] },
    });
  });

  it("are weeks from Monday, with only the days of the period", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-03-03", total: "999.00" },
      { branch: world.harbour, soldOn: "2026-03-04", total: "10.00" },
      { branch: world.harbour, soldOn: "2026-03-08", total: "20.00" },
      { branch: world.harbour, soldOn: "2026-03-09", total: "5.00" },
      { branch: world.harbour, soldOn: "2026-04-10", total: "7.00" },
      { branch: world.harbour, soldOn: "2026-04-11", total: "999.00" },
    ]);

    expect(
      await getSalesOverviewQuery({
        period: { from: "2026-03-04", to: "2026-04-10" },
        branchId: undefined,
      }),
    ).toMatchObject({
      step: "week",
      days: [
        "2026-03-02",
        "2026-03-09",
        "2026-03-16",
        "2026-03-23",
        "2026-03-30",
        "2026-04-06",
      ],
      revenue: { trend: ["30.00", "5.00", 0, 0, 0, "7.00"] },
      orders: { trend: [2, 1, 0, 0, 0, 1] },
      averageOrder: { trend: ["15.00", "5.00", null, null, null, "7.00"] },
      series: [{ values: ["30.00", "5.00", 0, 0, 0, "7.00"] }],
    });
  });

  it("are months in a long period", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-01-14", total: "999.00" },
      { branch: world.harbour, soldOn: "2026-01-15", total: "10.00" },
      { branch: world.harbour, soldOn: "2026-01-31", total: "20.00" },
      { branch: world.harbour, soldOn: "2026-08-10", total: "7.00" },
    ]);

    expect(
      await getSalesOverviewQuery({
        period: { from: "2026-01-15", to: "2026-08-10" },
        branchId: undefined,
      }),
    ).toMatchObject({
      step: "month",
      days: [
        "2026-01-01",
        "2026-02-01",
        "2026-03-01",
        "2026-04-01",
        "2026-05-01",
        "2026-06-01",
        "2026-07-01",
        "2026-08-01",
      ],
      revenue: { trend: ["30.00", 0, 0, 0, 0, 0, 0, "7.00"] },
      orders: { trend: [2, 0, 0, 0, 0, 0, 0, 1] },
      averageOrder: {
        trend: ["15.00", null, null, null, null, null, null, "7.00"],
      },
    });
  });
});

describe("branches and products", () => {
  it("show the branches with sales, best first", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-03-10", total: "50.00" },
      { branch: world.harbour, soldOn: "2026-03-12", total: "40.00" },
      { branch: world.oldMill, soldOn: "2026-03-11", total: "1000.00" },
      { branch: world.riverside, soldOn: "2026-03-13", total: "5000.00" },
    ]);

    const overview = await getSalesOverviewQuery({
      period: THREE_DAYS,
      branchId: undefined,
    });

    expect(overview.series).toEqual([
      {
        key: world.oldMill.id,
        label: "Old Mill",
        color: 2,
        values: [0, "1000.00", 0],
      },
      {
        key: world.harbour.id,
        label: "Harbour",
        color: 1,
        values: ["50.00", 0, "40.00"],
      },
    ]);
    expect(overview.bestBranches).toEqual([
      { id: world.oldMill.id, name: "Old Mill", revenue: "1000.00" },
      { id: world.harbour.id, name: "Harbour", revenue: "90.00" },
    ]);
  });

  it("order the series of branches with the same revenue by name", async () => {
    await addSales(world.acme, [
      { branch: world.riverside, soldOn: "2026-03-10", total: "80.00" },
      { branch: world.harbour, soldOn: "2026-03-12", total: "80.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: THREE_DAYS, branchId: undefined }),
    ).toMatchObject({ series: [{ label: "Harbour" }, { label: "Riverside" }] });
  });

  it("show the five best products, the same revenue by name", async () => {
    const soldOn = "2026-03-10";
    const branch = world.harbour;
    await addSales(world.acme, [
      { branch, soldOn, product: "Water", total: "10.00" },
      { branch, soldOn, product: "Bread", total: "50.00" },
      { branch, soldOn, product: "Tea", total: "95.00" },
      { branch, soldOn, product: "Apples", total: "50.00" },
      { branch, soldOn, product: "Cake", total: "20.00" },
      { branch, soldOn, product: "Coffee", total: "900.00" },
      {
        branch: world.oldMill,
        soldOn,
        product: "Coffee",
        total: "100.00",
      },
    ]);

    const { bestProducts } = await getSalesOverviewQuery({
      period: THREE_DAYS,
      branchId: undefined,
    });

    expect(bestProducts).toEqual([
      { product: "Coffee", revenue: "1000.00" },
      { product: "Tea", revenue: "95.00" },
      { product: "Apples", revenue: "50.00" },
      { product: "Bread", revenue: "50.00" },
      { product: "Cake", revenue: "20.00" },
    ]);
  });

  it("offer every branch by name, also one without sales", async () => {
    await addSales(world.acme, [
      { branch: world.riverside, soldOn: "2026-03-10", total: "80.00" },
    ]);

    const { branch, branches } = await getSalesOverviewQuery({
      period: THREE_DAYS,
      branchId: undefined,
    });

    expect(branch).toBeNull();
    expect(branches).toEqual([world.harbour, world.oldMill, world.riverside]);
  });
});

describe("a chosen branch", () => {
  it("narrows everything except the list of branches", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-03-07", total: "30.00" },
      { branch: world.harbour, soldOn: "2026-03-10", total: "100.00" },
      { branch: world.oldMill, soldOn: "2026-03-07", total: "700.00" },
      { branch: world.oldMill, soldOn: "2026-03-10", total: "800.00" },
      {
        branch: world.oldMill,
        soldOn: "2026-03-11",
        total: "900.00",
        product: "Tea",
      },
    ]);

    expect(
      await getSalesOverviewQuery({
        period: THREE_DAYS,
        branchId: world.harbour.id,
      }),
    ).toEqual({
      branches: [world.harbour, world.oldMill, world.riverside],
      branch: world.harbour,
      step: "day",
      days: ["2026-03-10", "2026-03-11", "2026-03-12"],
      revenue: {
        value: "100.00",
        previous: "30.00",
        trend: ["100.00", 0, 0],
      },
      orders: { value: 1, previous: 1, trend: [1, 0, 0] },
      averageOrder: {
        value: "100.00",
        previous: "30.00",
        trend: ["100.00", null, null],
      },
      series: [
        {
          key: world.harbour.id,
          label: "Harbour",
          color: 1,
          values: ["100.00", 0, 0],
        },
      ],
      bestBranches: [
        { id: world.harbour.id, name: "Harbour", revenue: "100.00" },
      ],
      bestProducts: [{ product: "Coffee", revenue: "100.00" }],
    });
  });
});

describe("a period without sales", () => {
  it("has zeros, no average and empty lists", async () => {
    await addSales(world.acme, [
      { branch: world.harbour, soldOn: "2026-03-07", total: "30.00" },
    ]);

    expect(
      await getSalesOverviewQuery({ period: THREE_DAYS, branchId: undefined }),
    ).toMatchObject({
      revenue: { value: "0.00", previous: "30.00", trend: [0, 0, 0] },
      orders: { value: 0, previous: 1, trend: [0, 0, 0] },
      averageOrder: {
        value: null,
        previous: "30.00",
        trend: [null, null, null],
      },
      series: [],
      bestBranches: [],
      bestProducts: [],
    });
  });
});
