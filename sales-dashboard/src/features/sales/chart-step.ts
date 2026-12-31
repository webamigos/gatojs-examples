import { daysOf, type Period } from "@/features/charts/periods";
import type { Step } from "@/features/charts/steps";

const MOST_DAYS_BY_DAY = 31;
const MOST_DAYS_BY_WEEK = 183;

export function chartStepOf(period: Period): Step {
  const { length } = daysOf(period);
  if (length <= MOST_DAYS_BY_DAY) {
    return "day";
  }
  return length <= MOST_DAYS_BY_WEEK ? "week" : "month";
}
