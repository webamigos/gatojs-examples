import { setTimeout as sleep } from "node:timers/promises";
import { reportSchema } from "@/features/reports/contracts/reports.schemas";
import { reportsService } from "@/features/reports/services/reports-service";
import {
  ServiceCallError,
  type ServiceCaller,
} from "@/shared/lib/external-services";

const demoTitles = ["Costs in 2026", "Sales by month", "Visits per office"];
const ATTEMPTS = 60;
const PAUSE_MS = 2_000;

function isUnavailable(error: unknown): boolean {
  return (
    error instanceof ServiceCallError &&
    error.code === "core.external-unavailable"
  );
}

async function createReport(
  caller: ServiceCaller,
  title: string,
): Promise<void> {
  await reportsService.call(caller, {
    method: "POST",
    path: "/v1/reports",
    body: { title },
    idempotencyKey: `demo-${title.toLowerCase().replaceAll(" ", "-")}`,
    response: reportSchema,
  });
}

export async function createDemoReports(caller: ServiceCaller): Promise<void> {
  for (const title of demoTitles) {
    for (let attempt = 1; ; attempt += 1) {
      try {
        await createReport(caller, title);
        break;
      } catch (error) {
        // WHY: at the first start uv still downloads the Python packages of the service.
        if (!isUnavailable(error) || attempt === ATTEMPTS) {
          throw error;
        }
        await sleep(PAUSE_MS);
      }
    }
  }
}
