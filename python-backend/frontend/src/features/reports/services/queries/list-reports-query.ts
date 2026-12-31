import "server-only";

import { z } from "zod";
import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { runInRequestOrganization } from "@/shared/lib/tenant-scope";
import { reportSchema, type Report } from "../../contracts/reports.schemas";
import { reportsService } from "../reports-service";

export async function listReportsQuery(): Promise<Report[]> {
  const context = await requireModuleAccess("reports");

  return runInRequestOrganization(context, () =>
    reportsService.call(context, {
      method: "GET",
      path: "/v1/reports",
      response: z.array(reportSchema),
    }),
  );
}
