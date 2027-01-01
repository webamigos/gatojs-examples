import type { ChosenPeriod } from "@/features/charts/chosen-period";
import type { ChartValue } from "@/features/charts/contracts/chart-value";
import type { Period } from "@/features/charts/periods";
import type { ChartColor } from "@/features/charts/plotted-series";
import type { Step } from "@/features/charts/steps";

export interface SalesFilters {
  chosen: ChosenPeriod;
  branchId: string | undefined;
}

export interface SalesSelection {
  period: Period;
  branchId: string | undefined;
}

export interface BranchName {
  id: string;
  name: string;
}

export interface SalesFigure {
  value: ChartValue;
  previous: ChartValue;
  trend: ChartValue[];
}

export interface BranchStepRevenue {
  branchId: string;
  day: string;
  revenue: string;
}

export interface BranchRevenue extends BranchName {
  revenue: string;
}

export interface ProductRevenue {
  product: string;
  revenue: string;
}

export interface RevenueSeries {
  key: string;
  label: string;
  color?: ChartColor;
  values: ChartValue[];
}

export interface SalesOverview {
  branches: BranchName[];
  branch: BranchName | null;
  step: Step;
  days: string[];
  revenue: SalesFigure;
  orders: SalesFigure;
  averageOrder: SalesFigure;
  series: RevenueSeries[];
  bestBranches: BranchRevenue[];
  bestProducts: ProductRevenue[];
}
