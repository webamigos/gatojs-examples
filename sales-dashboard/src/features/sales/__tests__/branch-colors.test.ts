import { describe, expect, it } from "vitest";
import { branchColors } from "../branch-colors";

const named = (name: string) => ({ id: `${name}-id`, name });

describe("branchColors", () => {
  it("gives the first six branches of the list the colors 1 to 6", () => {
    const colors = branchColors(["a", "b", "c", "d", "e", "f"].map(named));

    expect([...colors]).toEqual([
      ["a-id", 1],
      ["b-id", 2],
      ["c-id", 3],
      ["d-id", 4],
      ["e-id", 5],
      ["f-id", 6],
    ]);
  });

  it("leaves the seventh branch without a color of its own", () => {
    const colors = branchColors(["a", "b", "c", "d", "e", "f", "g"].map(named));

    expect(colors.get("g-id")).toBeUndefined();
  });

  it("has no colors without branches", () => {
    expect([...branchColors([])]).toEqual([]);
  });
});
