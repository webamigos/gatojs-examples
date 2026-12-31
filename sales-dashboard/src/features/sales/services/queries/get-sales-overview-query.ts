import "server-only";

import type { ChartValue } from "@/features/charts/contracts/chart-value";
import { fillDays, previousPeriod } from "@/features/charts/periods";
import { stepsOf } from "@/features/charts/steps";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { compareDecimals } from "@/shared/lib/numbers";
import { prisma } from "@/shared/lib/prisma";
import { branchColors } from "../../branch-colors";
import { chartStepOf } from "../../chart-step";
import type {
  BranchName,
  BranchRevenue,
  SalesOverview,
  SalesSelection,
} from "../../contracts/sales.types";
import { revenueSeries } from "../../revenue-series";
import { branchScope } from "../branch-scope";
import {
  branchRevenueBySteps,
  totalsBySteps,
  type StepTotals,
} from "../sales-by-step";
import {
  bestProducts,
  firstSaleDay,
  revenueOfBranches,
  salesTotals,
} from "../sales-sums";

function visibleBranches(context: OrgContext): Promise<BranchName[]> {
  const { organizationId } = context;
  return prisma.branch.findMany({
    where: branchScope.where(context, { organizationId }),
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

function bestFirst(
  branches: readonly BranchName[],
  revenues: ReadonlyMap<string, string>,
): BranchRevenue[] {
  return branches
    .flatMap((branch) => {
      const revenue = revenues.get(branch.id);
      return revenue === undefined ? [] : [{ ...branch, revenue }];
    })
    .sort((one, other) => compareDecimals(other.revenue, one.revenue));
}

export async function getSalesOverviewQuery({
  period,
  branchId,
}: SalesSelection): Promise<SalesOverview> {
  const context = await requireModuleAccess("sales");
  const { organizationId } = context;
  const branches = await visibleBranches(context);
  const branch = branches.find(({ id }) => id === branchId) ?? null;
  const filter =
    branch === null
      ? { organizationId }
      : { organizationId, branchId: branch.id };
  const step = chartStepOf(period);
  const comparedPeriod = previousPeriod(period);
  const steps = {
    organizationId,
    visibleBranchIds: (branch === null ? branches : [branch]).map(
      ({ id }) => id,
    ),
    period,
    step,
  };

  const [now, before, firstDay, branchTotals, products, branchRows, stepRows] =
    await Promise.all([
      salesTotals(context, filter, period),
      salesTotals(context, filter, comparedPeriod),
      firstSaleDay(context, filter),
      revenueOfBranches(context, filter, period),
      bestProducts(context, filter, period),
      branchRevenueBySteps(steps),
      totalsBySteps(steps),
    ]);

  // WHY: a period from before the first sale is only partly filled, so a comparison with it
  // would show a growth that never happened.
  const compared =
    firstDay !== null && firstDay <= comparedPeriod.from ? before : null;
  const trendOf = (value: (row: StepTotals) => ChartValue, missing: 0 | null) =>
    fillDays(period, stepRows, { step, day: ({ day }) => day, value, missing });
  const bestBranches = bestFirst(branches, branchTotals);

  return {
    branches,
    branch,
    step,
    days: stepsOf(period, step),
    revenue: {
      value: now.revenue,
      previous: compared?.revenue ?? null,
      trend: trendOf(({ revenue }) => revenue, 0),
    },
    orders: {
      value: now.orders,
      previous: compared?.orders ?? null,
      trend: trendOf(({ orders }) => orders, 0),
    },
    averageOrder: {
      value: now.averageOrder,
      previous: compared?.averageOrder ?? null,
      trend: trendOf(({ averageOrder }) => averageOrder, null),
    },
    series: revenueSeries(
      period,
      step,
      bestBranches,
      branchRows,
      branchColors(branches),
    ),
    bestBranches,
    bestProducts: products,
  };
}
