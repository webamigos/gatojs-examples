import type { ChosenPeriod } from "@/features/charts/chosen-period";

export const SALES_PATH = "/sales";

export function salesHref(
  { choice, from, to }: ChosenPeriod,
  branchId: string | undefined,
): string {
  const params = new URLSearchParams({ period: choice });
  if (choice === "custom") {
    params.set("from", from);
    params.set("to", to);
  }
  if (branchId !== undefined) {
    params.set("branch", branchId);
  }
  return `${SALES_PATH}?${params}`;
}
