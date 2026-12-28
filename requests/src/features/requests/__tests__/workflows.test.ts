import { describe, expect, it } from "vitest";
import type { PurchaseRequest } from "@/generated/prisma/client";
import { workflows } from "../workflows";

const request: PurchaseRequest = {
  id: "0190a7e2-0000-7000-8000-000000000001",
  organizationId: "0190a7e2-0000-7000-8000-000000000002",
  createdById: "0190a7e2-0000-7000-8000-000000000003",
  number: "PR/1/12/2026",
  title: "Desk",
  amountCents: 500_000,
  status: "PENDING",
  createdAt: new Date("2026-12-01T10:00:00.000Z"),
  statusSince: new Date("2026-12-01T10:00:00.000Z"),
};

describe("the registration of the request workflow", () => {
  it("registers one workflow, the workflow of requests", () => {
    expect(workflows).toHaveLength(1);
    expect(workflows[0]).toMatchObject({
      workflow: { key: "requests.request" },
      labelKey: "request",
      event: "requests.request-transitioned",
    });
  });

  it("describes a request by its number and title and links its page", () => {
    expect(workflows[0]?.describe(request)).toEqual({
      label: "PR/1/12/2026 · Desk",
      href: "/requests/0190a7e2-0000-7000-8000-000000000001",
    });
  });

  it("leaves the requests a person wrote out of that person's list", () => {
    expect(workflows[0]?.where?.({ userId: "u1" })).toEqual({
      OR: [{ createdById: null }, { createdById: { not: "u1" } }],
    });
  });

  it("filters nothing without a person", () => {
    expect(workflows[0]?.where?.({ userId: null })).toEqual({});
  });
});
