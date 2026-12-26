import "server-only";

import { readExternalServiceEnv } from "@gatojs/env";
import { defineExternalService } from "@/shared/lib/external-services";

export const reportsService = defineExternalService({
  id: "reports",
  env: () => readExternalServiceEnv("REPORTS", process.env),
  timeoutMs: 10_000,
  attemptTimeoutMs: 3_000,
});
