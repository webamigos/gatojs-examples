import { describe, expect, it } from "vitest";
import {
  DEMO_BRANCHES,
  demoSales,
  FALLING_BRANCH,
  type DemoSale,
} from "../demo-sales-plan";

const FIRST_DAY = "2025-11-01";
const LAST_DAY = "2026-12-31";

const everySale = () =>
  demoSales({ firstDay: FIRST_DAY, from: FIRST_DAY, to: LAST_DAY });

function revenue(sales: readonly DemoSale[], from: string, to: string): number {
  return sales
    .filter(({ soldOn }) => soldOn >= from && soldOn <= to)
    .reduce((sum, { total }) => sum + Number(total), 0);
}

describe("the demo branches", () => {
  it("are five, and Station Road is the one that falls", () => {
    expect(DEMO_BRANCHES).toEqual([
      "Harbour",
      "Market Square",
      "Old Mill",
      "Riverside",
      "Station Road",
    ]);
    expect(FALLING_BRANCH).toBe("Station Road");
  });
});

describe("demoSales", () => {
  it("gives the same sales every time", () => {
    expect(everySale()).toEqual(everySale());
  });

  it("sells from the first to the last day of the range only", () => {
    const days = demoSales({
      firstDay: FIRST_DAY,
      from: "2026-03-10",
      to: "2026-03-12",
    }).map(({ soldOn }) => soldOn);

    expect([...new Set(days)]).toEqual([
      "2026-03-10",
      "2026-03-11",
      "2026-03-12",
    ]);
  });

  it.each([
    ["the first day", "2025-11-01", "2025-11-02"],
    ["the end of a year", "2025-12-31", "2026-01-01"],
    ["the middle of a month", "2026-03-17", "2026-03-18"],
  ])("only adds sales when it goes on after %s", (_, lastDay, nextDay) => {
    expect([
      ...demoSales({ firstDay: FIRST_DAY, from: FIRST_DAY, to: lastDay }),
      ...demoSales({ firstDay: FIRST_DAY, from: nextDay, to: LAST_DAY }),
    ]).toEqual(everySale());
  });

  it("writes every total above zero with two decimals", () => {
    const wrongTotals = everySale().filter(
      ({ total }) => !/^\d+\.\d{2}$/.test(total) || Number(total) <= 0,
    );

    expect(wrongTotals).toEqual([]);
  });

  it("sells at least five products, only in the demo branches", () => {
    const sales = everySale();

    expect(
      new Set(sales.map(({ product }) => product)).size,
    ).toBeGreaterThanOrEqual(5);
    expect([...new Set(sales.map(({ branch }) => branch))].sort()).toEqual([
      "Harbour",
      "Market Square",
      "Old Mill",
      "Riverside",
      "Station Road",
    ]);
  });

  it("lets Station Road fall below half of its first 90 days", () => {
    const sales = everySale().filter(({ branch }) => branch === "Station Road");
    const firstDays = revenue(sales, "2025-11-01", "2026-01-29");
    const lastDays = revenue(sales, "2026-10-03", "2026-12-31");

    expect(lastDays).toBeGreaterThan(0);
    expect(lastDays).toBeLessThan(firstDays / 2);
  });

  it("sells more in November than in July in the other branches", () => {
    const sales = everySale().filter(({ branch }) => branch !== "Station Road");
    const july = revenue(sales, "2026-07-01", "2026-07-31");
    const november = revenue(sales, "2026-11-01", "2026-11-30");

    expect(november).toBeGreaterThan(july);
  });
});
