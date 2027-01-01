import { describe, expect, it } from "vitest";
import { revenueSeries } from "../revenue-series";

const HARBOUR = { id: "harbour-id", name: "Harbour" };
const OLD_MILL = { id: "old-mill-id", name: "Old Mill" };
const COLORS = new Map([
  ["harbour-id", 1],
  ["old-mill-id", 2],
] as const);
const THREE_DAYS = { from: "2026-03-10", to: "2026-03-12" };

describe("revenueSeries", () => {
  it("has one series per branch, in the order of the branches", () => {
    expect(
      revenueSeries(
        THREE_DAYS,
        "day",
        [OLD_MILL, HARBOUR],
        [
          { branchId: "harbour-id", day: "2026-03-12", revenue: "20.00" },
          { branchId: "old-mill-id", day: "2026-03-10", revenue: "1500.50" },
          { branchId: "harbour-id", day: "2026-03-10", revenue: "7.10" },
        ],
        COLORS,
      ),
    ).toEqual([
      {
        key: "old-mill-id",
        label: "Old Mill",
        color: 2,
        values: ["1500.50", 0, 0],
      },
      {
        key: "harbour-id",
        label: "Harbour",
        color: 1,
        values: ["7.10", 0, "20.00"],
      },
    ]);
  });

  it("starts a week on Monday, also when the period starts on Wednesday", () => {
    expect(
      revenueSeries(
        { from: "2026-03-04", to: "2026-03-15" },
        "week",
        [HARBOUR],
        [
          { branchId: "harbour-id", day: "2026-03-02", revenue: "10.00" },
          { branchId: "harbour-id", day: "2026-03-09", revenue: "20.00" },
        ],
        COLORS,
      ),
    ).toEqual([
      {
        key: "harbour-id",
        label: "Harbour",
        color: 1,
        values: ["10.00", "20.00"],
      },
    ]);
  });

  it("starts a month on its first day, also when the period starts later", () => {
    expect(
      revenueSeries(
        { from: "2026-01-15", to: "2026-03-10" },
        "month",
        [HARBOUR],
        [
          { branchId: "harbour-id", day: "2026-01-01", revenue: "10.00" },
          { branchId: "harbour-id", day: "2026-03-01", revenue: "30.00" },
        ],
        COLORS,
      ),
    ).toEqual([
      {
        key: "harbour-id",
        label: "Harbour",
        color: 1,
        values: ["10.00", 0, "30.00"],
      },
    ]);
  });

  it("leaves out the color of a branch that has none", () => {
    const [series] = revenueSeries(THREE_DAYS, "day", [HARBOUR], [], new Map());

    expect(series?.color).toBeUndefined();
  });

  it("has no series without branches", () => {
    expect(revenueSeries(THREE_DAYS, "day", [], [], COLORS)).toEqual([]);
  });

  it("does not show the rows of a branch that is not on the list", () => {
    expect(
      revenueSeries(
        THREE_DAYS,
        "day",
        [HARBOUR],
        [
          { branchId: "old-mill-id", day: "2026-03-10", revenue: "99.00" },
          { branchId: "harbour-id", day: "2026-03-11", revenue: "20.00" },
        ],
        COLORS,
      ),
    ).toEqual([
      {
        key: "harbour-id",
        label: "Harbour",
        color: 1,
        values: [0, "20.00", 0],
      },
    ]);
  });
});
