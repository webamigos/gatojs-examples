import { fc, test } from "@fast-check/vitest";
import { describe, expect, it } from "vitest";
import type { PurchaseRequest } from "@/generated/prisma/client";
import { missingWorkflowMessages } from "@/features/workflows/testing";
import en from "../i18n/en.json";
import {
  FINANCE_APPROVAL_FROM_CENTS,
  requestWorkflow,
} from "../request-workflow";

function requestOf(amountCents: number): PurchaseRequest {
  return {
    id: "0190a7e2-0000-7000-8000-000000000001",
    organizationId: "0190a7e2-0000-7000-8000-000000000002",
    createdById: "0190a7e2-0000-7000-8000-000000000003",
    number: "PR/1/12/2026",
    title: "Desk",
    amountCents,
    status: "PENDING",
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    statusSince: new Date("2026-12-01T10:00:00.000Z"),
  };
}

function needsOf(amountCents: number) {
  return requestWorkflow.transitions.approve.approvals?.needs(
    requestOf(amountCents),
  );
}

describe("the workflow of requests", () => {
  it("has a text for every status and transition", () => {
    expect(missingWorkflowMessages(requestWorkflow, en)).toEqual([]);
  });

  it("asks for the finance approval from 5,000.00 EUR", () => {
    expect(FINANCE_APPROVAL_FROM_CENTS).toBe(500_000);
  });

  it("needs only the department approval below 5,000.00 EUR", () => {
    expect(needsOf(499_999)).toEqual(["requests.approve-department"]);
  });

  it.each([500_000, 1_860_000])(
    "needs the department and the finance approval for %i cents",
    (amountCents) => {
      expect(needsOf(amountCents)).toEqual([
        "requests.approve-department",
        "requests.approve-finance",
      ]);
    },
  );

  test.prop([fc.integer({ min: 1, max: 499_999 })])(
    "needs one approval for any amount below 5,000.00 EUR",
    (amountCents) => {
      expect(needsOf(amountCents)).toEqual(["requests.approve-department"]);
    },
  );

  test.prop([fc.integer({ min: 500_000, max: 999_999_999 })])(
    "needs two approvals for any amount from 5,000.00 EUR",
    (amountCents) => {
      expect(needsOf(amountCents)).toEqual([
        "requests.approve-department",
        "requests.approve-finance",
      ]);
    },
  );

  it("starts a new round of approvals when the amount or the author changes", () => {
    expect(requestWorkflow.transitions.approve.approvals?.covers).toEqual([
      "amountCents",
      "createdById",
    ]);
  });

  it("counts the time in a status from statusSince", () => {
    expect(requestWorkflow.since).toBe("statusSince");
  });

  it("keeps the permission and the own-request refusal of approve", () => {
    expect(requestWorkflow.transitions.approve.permission).toBe(
      "requests.decide",
    );
    expect(
      requestWorkflow.transitions.approve.refuse?.(requestOf(500_000), {
        userId: "0190a7e2-0000-7000-8000-000000000003",
      }),
    ).toBe("requests.own-request");
  });

  it("asks no approvals for reject and reopen", () => {
    expect(requestWorkflow.transitions.reject.approvals).toBeUndefined();
    expect(requestWorkflow.transitions.reopen.approvals).toBeUndefined();
  });
});
