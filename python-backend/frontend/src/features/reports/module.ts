import { defineModule } from "@/shared/lib/modules/define-module";

export default defineModule({
  key: "reports",
  nav: [
    {
      id: "reports.home",
      href: "/reports",
      labelKey: "nav",
      icon: "file-text",
      order: 20,
    },
  ],
  routePrefixes: ["/reports"],
  commands: ["reports.create-report"],
});
