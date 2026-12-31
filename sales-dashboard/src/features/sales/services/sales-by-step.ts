import "server-only";

import type { Period } from "@/features/charts/periods";
import type { Step } from "@/features/charts/steps";
import { prisma } from "@/shared/lib/prisma";
import { withoutTenantScope } from "@/shared/lib/tenant-scope";
import type { BranchStepRevenue } from "../contracts/sales.types";

const REASON =
  "sums by week and month need date_trunc; the SQL filters by organization_id and by the branches the person may see";

export interface StepSelection {
  organizationId: string;
  visibleBranchIds: string[];
  period: Period;
  step: Step;
}

export interface StepTotals {
  day: string;
  revenue: string;
  orders: number;
  averageOrder: string;
}

export function branchRevenueBySteps({
  organizationId,
  visibleBranchIds,
  period: { from, to },
  step,
}: StepSelection): Promise<BranchStepRevenue[]> {
  return withoutTenantScope(
    REASON,
    () => prisma.$queryRaw<BranchStepRevenue[]>`
      SELECT
        date_trunc(${step}, sold_on::timestamp)::date::text AS "day",
        branch_id::text AS "branchId",
        sum(total)::text AS "revenue"
      FROM sales
      WHERE organization_id = ${organizationId}::uuid
        AND branch_id = ANY(${visibleBranchIds}::uuid[])
        AND sold_on BETWEEN ${from}::date AND ${to}::date
      GROUP BY 1, 2`,
  );
}

export function totalsBySteps({
  organizationId,
  visibleBranchIds,
  period: { from, to },
  step,
}: StepSelection): Promise<StepTotals[]> {
  return withoutTenantScope(
    REASON,
    () => prisma.$queryRaw<StepTotals[]>`
      SELECT
        date_trunc(${step}, sold_on::timestamp)::date::text AS "day",
        sum(total)::text AS "revenue",
        count(*)::int AS "orders",
        round(avg(total), 2)::text AS "averageOrder"
      FROM sales
      WHERE organization_id = ${organizationId}::uuid
        AND branch_id = ANY(${visibleBranchIds}::uuid[])
        AND sold_on BETWEEN ${from}::date AND ${to}::date
      GROUP BY 1`,
  );
}
