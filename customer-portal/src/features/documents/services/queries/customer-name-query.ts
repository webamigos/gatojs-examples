import "server-only";

import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { prisma } from "@/shared/lib/prisma";

export async function customerNameQuery(): Promise<string> {
  const { organizationId } = await requireModuleAccess("documents");
  const { name } = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { name: true },
  });
  return name;
}
