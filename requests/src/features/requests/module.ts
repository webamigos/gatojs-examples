import { defineModule } from "@/shared/lib/modules/define-module";

export default defineModule({
  key: "requests",
  requires: ["audit-logs", "numbering"],
  nav: [
    {
      id: "requests.home",
      href: "/requests",
      labelKey: "nav",
      icon: "file-text",
      order: 20,
    },
  ],
  routePrefixes: ["/requests"],
  roles: ["owner", "admin", "member"],
  permissions: {
    "requests.decide": {
      defaultRoles: ["owner", "admin"],
      labelKey: "permission-decide",
    },
  },
  commands: ["requests.create", "requests.decide"],
  auditActions: [
    { action: "request.created", labelKey: "action-request-created" },
    { action: "request.approved", labelKey: "action-request-approved" },
    { action: "request.rejected", labelKey: "action-request-rejected" },
  ],
});
