import { fillDays, type Period } from "@/features/charts/periods";
import type { ChartColor } from "@/features/charts/plotted-series";
import type { Step } from "@/features/charts/steps";
import type {
  BranchName,
  BranchStepRevenue,
  RevenueSeries,
} from "./contracts/sales.types";

export function revenueSeries(
  period: Period,
  step: Step,
  branches: readonly BranchName[],
  rows: readonly BranchStepRevenue[],
  colors: ReadonlyMap<string, ChartColor>,
): RevenueSeries[] {
  return branches.map(({ id, name }) => ({
    key: id,
    label: name,
    color: colors.get(id),
    values: fillDays(
      period,
      rows.filter(({ branchId }) => branchId === id),
      {
        step,
        day: (row) => row.day,
        value: (row) => row.revenue,
        missing: 0,
      },
    ),
  }));
}
