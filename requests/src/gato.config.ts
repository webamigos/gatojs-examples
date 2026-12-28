import { defineGatoConfig } from "@/shared/lib/modules/gato-config";

export default defineGatoConfig({
  security: { requestTenantGuard: "error" },
  organizationRoles: {
    accountant: {
      base: "member",
      label: { en: "Accountant" },
      permissions: ["requests.decide", "requests.approve-finance"],
    },
  },
});
