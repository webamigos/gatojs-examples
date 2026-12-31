import { describe, expect, it } from "vitest";
import { chartStepOf } from "../chart-step";

describe("chartStepOf", () => {
  it.each([
    ["1 day", "2026-01-01", "day"],
    ["31 days", "2026-01-31", "day"],
    ["32 days", "2026-02-01", "week"],
    ["183 days", "2026-07-02", "week"],
    ["184 days", "2026-07-03", "month"],
    ["a year", "2026-12-31", "month"],
  ])("draws %s from 2026-01-01 to %s by %s", (_, to, step) => {
    expect(chartStepOf({ from: "2026-01-01", to })).toBe(step);
  });
});
