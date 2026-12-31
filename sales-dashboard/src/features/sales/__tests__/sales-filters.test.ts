import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";
import type { ChosenPeriod } from "@/features/charts/chosen-period";
import { readSalesFilters } from "../contracts/sales-filters";
import { salesHref } from "../sales-address";

const TODAY = "2026-12-31";
const BRANCH = "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b";

const LAST_30_DAYS: ChosenPeriod = {
  choice: "30d",
  from: "2026-12-02",
  to: "2026-12-31",
};
const LAST_90_DAYS: ChosenPeriod = {
  choice: "90d",
  from: "2026-10-03",
  to: "2026-12-31",
};
const OWN_RANGE: ChosenPeriod = {
  choice: "custom",
  from: "2026-03-01",
  to: "2026-03-15",
};

describe("readSalesFilters", () => {
  it("chooses the last 30 days and all branches for an empty address", () => {
    expect(readSalesFilters({}, TODAY)).toEqual({
      chosen: LAST_30_DAYS,
      branchId: undefined,
    });
  });

  it("reads an own range and a branch", () => {
    expect(
      readSalesFilters(
        {
          period: "custom",
          from: "2026-03-01",
          to: "2026-03-15",
          branch: BRANCH,
        },
        TODAY,
      ),
    ).toEqual({ chosen: OWN_RANGE, branchId: BRANCH });
  });

  it("keeps the branch when the period is not valid", () => {
    expect(
      readSalesFilters({ period: "century", branch: BRANCH }, TODAY),
    ).toEqual({ chosen: LAST_30_DAYS, branchId: BRANCH });
  });

  it.each([
    ["a name", "harbour"],
    ["an empty text", ""],
    ["a repeated parameter", [BRANCH, BRANCH]],
  ])("ignores %s as a branch and keeps the period", (_, branch) => {
    expect(readSalesFilters({ period: "90d", branch }, TODAY)).toEqual({
      chosen: LAST_90_DAYS,
      branchId: undefined,
    });
  });

  test.prop([
    fc.oneof(
      fc.anything(),
      fc.record({
        period: fc.oneof(fc.constant("custom"), fc.anything()),
        from: fc.oneof(fc.string(), fc.anything()),
        to: fc.oneof(fc.string(), fc.anything()),
        branch: fc.anything(),
      }),
    ),
  ])("never throws", (input) => {
    expect(() => readSalesFilters(input, TODAY)).not.toThrow();
  });
});

describe("salesHref", () => {
  it.each([
    ["a ready period", LAST_30_DAYS, undefined, "/sales?period=30d"],
    [
      "a ready period with a branch",
      LAST_90_DAYS,
      BRANCH,
      "/sales?period=90d&branch=3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    ],
    [
      "an own range",
      OWN_RANGE,
      undefined,
      "/sales?period=custom&from=2026-03-01&to=2026-03-15",
    ],
    [
      "an own range with a branch",
      OWN_RANGE,
      BRANCH,
      "/sales?period=custom&from=2026-03-01&to=2026-03-15&branch=3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    ],
  ])("writes the address of %s", (_, chosen, branchId, address) => {
    expect(salesHref(chosen, branchId)).toBe(address);
  });

  it.each([
    ["a ready period", LAST_30_DAYS, undefined],
    ["a ready period with a branch", LAST_90_DAYS, BRANCH],
    ["an own range with a branch", OWN_RANGE, BRANCH],
  ])("gives the same filters back for %s", (_, chosen, branchId) => {
    const { searchParams } = new URL(
      salesHref(chosen, branchId),
      "https://example.com",
    );

    expect(readSalesFilters(Object.fromEntries(searchParams), TODAY)).toEqual({
      chosen,
      branchId,
    });
  });
});
