import { defineDataScope } from "@/shared/lib/auth/data-scope";

export const saleScope = defineDataScope({
  model: "Sale",
  everyRecord: "sales.view-all-branches",
  own: ({ userId }) => ({ branch: { managerId: userId } }),
});
