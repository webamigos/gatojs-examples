import { readChosenPeriod } from "@/features/charts/chosen-period";
import { idSchema } from "@/shared/lib/ids";
import { toRecord, valueOrUndefined } from "@/shared/lib/list/list-params";
import type { SalesFilters } from "./sales.types";

export function readSalesFilters(input: unknown, today: string): SalesFilters {
  return {
    chosen: readChosenPeriod(input, today),
    branchId: valueOrUndefined(idSchema, toRecord(input).branch),
  };
}
