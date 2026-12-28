import { defineWorkflow } from "@/features/workflows/define-workflow";

export const FINANCE_APPROVAL_FROM_CENTS = 500_000;

export const requestWorkflow = defineWorkflow({
  key: "requests.request",
  model: "PurchaseRequest",
  field: "status",
  since: "statusSince",
  initial: "PENDING",
  statuses: {
    PENDING: { labelKey: "status-PENDING", badge: "warning" },
    APPROVED: { labelKey: "status-APPROVED", badge: "success" },
    REJECTED: { labelKey: "status-REJECTED", badge: "destructive" },
  },
  transitions: {
    approve: {
      from: ["PENDING"],
      to: "APPROVED",
      permission: "requests.decide",
      labelKey: "transition-approve",
      approvals: {
        covers: ["amountCents", "createdById"],
        needs: ({ amountCents }) =>
          amountCents >= FINANCE_APPROVAL_FROM_CENTS
            ? ["requests.approve-department", "requests.approve-finance"]
            : ["requests.approve-department"],
      },
      refuse: (request, { userId }) =>
        userId !== null && request.createdById === userId
          ? "requests.own-request"
          : null,
    },
    reject: {
      from: ["PENDING"],
      to: "REJECTED",
      permission: "requests.decide",
      labelKey: "transition-reject",
      reason: "required",
      destructive: true,
    },
    reopen: {
      from: ["APPROVED", "REJECTED"],
      to: "PENDING",
      permission: "requests.reopen",
      labelKey: "transition-reopen",
      reason: "required",
    },
  },
});
