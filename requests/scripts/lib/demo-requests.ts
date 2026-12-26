import { nextNumber, withUniqueNumber } from "@/features/numbering/api";
import type { PurchaseRequestStatus } from "@/generated/prisma/enums";
import { requestNumbers } from "@/features/requests/request-numbers";
import { prisma } from "@/shared/lib/prisma";
import { DEFAULT_TIMEZONE } from "@/shared/lib/timezone";

interface DemoRequest {
  title: string;
  amountCents: number;
  status: PurchaseRequestStatus;
}

const demoRequests: DemoRequest[] = [
  { title: "Standing desk", amountCents: 34_990, status: "APPROVED" },
  { title: "Two monitors", amountCents: 41_800, status: "APPROVED" },
  { title: "Espresso machine", amountCents: 129_900, status: "REJECTED" },
  { title: "Whiteboard", amountCents: 8_950, status: "PENDING" },
  { title: "Office chairs, 4 pieces", amountCents: 71_600, status: "PENDING" },
  { title: "USB-C cables", amountCents: 4_275, status: "PENDING" },
];

export async function createDemoRequests(
  organizationId: string,
  userId: string,
): Promise<void> {
  const existing = await prisma.purchaseRequest.count({
    where: { organizationId },
  });
  if (existing > 0) {
    return;
  }
  for (const request of demoRequests) {
    await withUniqueNumber(requestNumbers, () =>
      prisma.$transaction(async (tx) => {
        const { number } = await nextNumber(
          tx,
          { organizationId, timezone: DEFAULT_TIMEZONE },
          requestNumbers,
        );
        await tx.purchaseRequest.create({
          data: { ...request, organizationId, createdById: userId, number },
        });
      }),
    );
  }
}
