import { describe, expect, it } from "vitest";
import salesModule from "../module";

describe("the sales module", () => {
  it("is open to every role", () => {
    expect(salesModule.roles).toEqual(["owner", "admin", "member"]);
  });

  it("lets owners and admins see every branch by default, not members", () => {
    expect(salesModule.permissions).toHaveProperty(
      ["sales.view-all-branches", "defaultRoles"],
      ["owner", "admin"],
    );
  });
});
