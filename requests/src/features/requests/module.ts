import { defineModule } from "@/shared/lib/modules/define-module";

export default defineModule({
  key: "requests",
  requires: ["audit-logs", "numbering", "workflows"],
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
    "requests.reopen": {
      defaultRoles: ["owner", "admin"],
      labelKey: "permission-reopen",
    },
  },
  commands: ["requests.create", "requests.transition"],
  auditActions: [
    { action: "request.created", labelKey: "action-request-created" },
  ],
});
