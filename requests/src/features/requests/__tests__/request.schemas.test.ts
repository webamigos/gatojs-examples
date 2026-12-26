import { describe, expect, it } from "vitest";
import { createRequestSchema, toCents } from "../contracts/request.schemas";

describe("createRequestSchema", () => {
  it.each([
    ["120", 12000],
    ["99.50", 9950],
    ["99,5", 9950],
    [" 0.01 ", 1],
    ["1.15", 115],
    ["9999999.99", 999999999],
  ])("reads the amount %s as %i cents", (amount, cents) => {
    const request = createRequestSchema.parse({ title: "Desk", amount });

    expect(toCents(request.amount)).toBe(cents);
  });

  it.each(["", "0", "0.00", "-5", "1.234", "1e3", "12 EUR", "10000000"])(
    "refuses the amount %j",
    (amount) => {
      expect(
        createRequestSchema.safeParse({ title: "Desk", amount }).success,
      ).toBe(false);
    },
  );

  it("trims the title and refuses an empty one", () => {
    expect(
      createRequestSchema.parse({ title: "  Desk ", amount: "1" }).title,
    ).toBe("Desk");
    expect(
      createRequestSchema.safeParse({ title: "  ", amount: "1" }).success,
    ).toBe(false);
  });
});
