import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { assertGlobalAdmin } from "@/shared/lib/auth/single-org-guard";

export const authPlugin = {
  id: "customers",
  hooks: {
    before: [
      {
        matcher: ({ path }) => path === "/organization/create",
        handler: createAuthMiddleware(async (ctx) => {
          const session = await getSessionFromCtx(ctx);
          assertGlobalAdmin(session?.user.role);
        }),
      },
    ],
  },
} satisfies BetterAuthPlugin;
