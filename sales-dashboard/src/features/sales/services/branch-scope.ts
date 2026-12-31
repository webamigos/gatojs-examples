import { defineDataScope } from "@/shared/lib/auth/data-scope";

export const branchScope = defineDataScope({
  model: "Branch",
  everyRecord: "sales.view-all-branches",
  own: ({ userId }) => ({ managerId: userId }),
});
