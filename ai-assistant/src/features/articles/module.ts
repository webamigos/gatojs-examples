import { defineModule } from "@/shared/lib/modules/define-module";

export default defineModule({
  key: "articles",
  nav: [
    {
      id: "articles.home",
      href: "/articles",
      labelKey: "nav",
      icon: "book-open",
      order: 20,
    },
  ],
  routePrefixes: ["/articles"],
  commands: [],
});
