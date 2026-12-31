import { defineModule } from "@/shared/lib/modules/define-module";

export default defineModule({
  key: "sales",
  requires: ["charts"],
  nav: [
    {
      id: "sales.home",
      href: "/sales",
      labelKey: "nav",
      icon: "chart-column",
      order: 20,
    },
  ],
  routePrefixes: ["/sales"],
  roles: ["owner", "admin", "member"],
  permissions: {
    "sales.view-all-branches": {
      defaultRoles: ["owner", "admin"],
      labelKey: "permission-view-all-branches",
    },
  },
});
