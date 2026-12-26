import "server-only";

import { requireModuleAccess } from "@/shared/lib/auth/require-module-access";
import { isId } from "@/shared/lib/ids";
import { prisma } from "@/shared/lib/prisma";
import type { RequestWithAuthor } from "../../contracts/request.types";

export async function getRequestQuery(
  id: string,
): Promise<RequestWithAuthor | null> {
  const { organizationId } = await requireModuleAccess("requests");
  if (!isId(id)) {
    return null;
  }
  return prisma.purchaseRequest.findFirst({
    where: { id, organizationId },
    include: { createdBy: { select: { name: true } } },
  });
}
