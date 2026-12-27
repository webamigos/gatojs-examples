import { defineGatoConfig } from "@/shared/lib/modules/gato-config";

export default defineGatoConfig({
  app: { homePath: "/documents" },
  modules: { dashboard: { nav: { "dashboard.home": { hidden: true } } } },
  security: { requestTenantGuard: "error" },
});
