import { fc, test } from "@fast-check/vitest";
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

  test.prop([fc.uniqueArray(fc.uuid(), { minLength: 1, maxLength: 12 })])(
    "gives each of the first six branches its own color, whatever branches come after them",
    (ids) => {
      const colors = branchColors(ids.map((id) => ({ id, name: id })));
      const ofFirstSix = branchColors(
        ids.slice(0, 6).map((id) => ({ id, name: id })),
      );

      expect([...colors.keys()]).toEqual(ids.slice(0, 6));
      expect(new Set(colors.values()).size).toBe(colors.size);
      expect([...colors]).toEqual([...ofFirstSix]);
    },
  );
});
