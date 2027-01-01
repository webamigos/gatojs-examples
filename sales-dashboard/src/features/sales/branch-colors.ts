import type { ChartColor } from "@/features/charts/plotted-series";
import type { BranchName } from "./contracts/sales.types";

const COLORS: readonly ChartColor[] = [1, 2, 3, 4, 5, 6];

export function branchColors(
  branches: readonly BranchName[],
): ReadonlyMap<string, ChartColor> {
  return new Map(
    COLORS.slice(0, branches.length).map((color, index) => [
      branches[index].id,
      color,
    ]),
  );
}
