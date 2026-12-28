import { describe, expect, it } from "vitest";
import gatoConfig from "@/gato.config";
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

  it("gives the department approval to owners and admins by default", () => {
    expect(requestsModule.permissions).toHaveProperty(
      ["requests.approve-department", "defaultRoles"],
      ["owner", "admin"],
    );
  });

  it("gives the finance approval to nobody by default", () => {
    expect(requestsModule.permissions).toHaveProperty(
      ["requests.approve-finance", "defaultRoles"],
      [],
    );
  });

  it("links the waiting list for people who decide", () => {
    expect(requestsModule.nav).toContainEqual(
      expect.objectContaining({
        id: "requests.waiting",
        href: "/waiting",
        labelKey: "nav-waiting",
        order: 15,
        permission: "requests.decide",
      }),
    );
  });

  it("keeps the link to the list of requests", () => {
    expect(requestsModule.nav).toContainEqual(
      expect.objectContaining({ id: "requests.home", href: "/requests" }),
    );
  });
});

describe("the project's organization roles", () => {
  it("has an accountant who decides and gives the finance approval", () => {
    expect(gatoConfig.organizationRoles?.accountant).toEqual({
      base: "member",
      label: { en: "Accountant" },
      permissions: ["requests.decide", "requests.approve-finance"],
    });
  });
});
