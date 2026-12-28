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
    {
      id: "requests.waiting",
      href: "/waiting",
      labelKey: "nav-waiting",
      icon: "inbox",
      order: 15,
      permission: "requests.decide",
    },
  ],
  routePrefixes: ["/requests"],
  roles: ["owner", "admin", "member"],
  permissions: {
    "requests.decide": {
      defaultRoles: ["owner", "admin"],
      labelKey: "permission-decide",
    },
    "requests.approve-department": {
      defaultRoles: ["owner", "admin"],
      labelKey: "permission-approve-department",
    },
    "requests.approve-finance": {
      defaultRoles: [],
      labelKey: "permission-approve-finance",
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
