import { defineWorkflow } from "@/features/workflows/define-workflow";

export const requestWorkflow = defineWorkflow({
  key: "requests.request",
  model: "PurchaseRequest",
  field: "status",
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
