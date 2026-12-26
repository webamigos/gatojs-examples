import { describe, expect, it } from "vitest";
import requestsModule from "../module";

describe("the requests module", () => {
  it("is open to every role", () => {
    expect(requestsModule.roles).toEqual(["owner", "admin", "member"]);
  });

  it.each(["requests.decide", "requests.reopen"])(
    "gives %s to owners and admins by default, not to members",
    (permission) => {
      expect(requestsModule.permissions).toHaveProperty(
        [permission, "defaultRoles"],
        ["owner", "admin"],
      );
    },
  );
});
