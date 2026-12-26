import { defineNumbering } from "@/features/numbering/define-numbering";

export const requestNumbers = defineNumbering({
  key: "requests.request",
  model: "PurchaseRequest",
  field: "number",
  format: "PR/{n}/{MM}/{YYYY}",
  reset: "monthly",
});
