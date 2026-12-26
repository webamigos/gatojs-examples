import { describe, expect, it } from "vitest";
import requestsModule from "../module";

describe("the requests module", () => {
  it("is open to every role", () => {
    expect(requestsModule.roles).toEqual(["owner", "admin", "member"]);
  });

  it("lets owners and admins decide by default, not members", () => {
    expect(requestsModule.permissions).toMatchObject({
      "requests.decide": { defaultRoles: ["owner", "admin"] },
    });
  });
});
