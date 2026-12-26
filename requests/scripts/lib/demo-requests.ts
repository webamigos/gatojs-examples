import { nextNumber, withUniqueNumber } from "@/features/numbering/api";
import { requestNumbers } from "@/features/requests/request-numbers";
import { requestWorkflow } from "@/features/requests/request-workflow";
import { applyTransition, startWorkflow } from "@/features/workflows/api";
import type { TransitionInput } from "@/features/workflows/contracts/transition.schemas";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import type { OrgRole } from "@/shared/lib/auth/roles";
import { prisma } from "@/shared/lib/prisma";
import { DEFAULT_TIMEZONE } from "@/shared/lib/timezone";

type DemoChange = Omit<TransitionInput, "recordId">;

interface DemoRequest {
  title: string;
  amountCents: number;
  author: OrgContext;
  changes: DemoChange[];
}

export interface DemoPeople {
  annaId: string;
  basiaId: string;
}

const approve: DemoChange = { transition: "approve", from: "PENDING" };

function demoRequests(anna: OrgContext, basia: OrgContext): DemoRequest[] {
  return [
    {
      title: "Standing desk",
      amountCents: 34_990,
      author: basia,
      changes: [approve],
    },
    {
      title: "Two monitors",
      amountCents: 41_800,
      author: basia,
      changes: [
        approve,
        {
          transition: "reopen",
          from: "APPROVED",
          reason: "The shop has changed the price",
        },
        approve,
      ],
    },
    {
      title: "Espresso machine",
      amountCents: 129_900,
      author: basia,
      changes: [
        {
          transition: "reject",
          from: "PENDING",
          reason: "The old one still works",
        },
      ],
    },
    { title: "Whiteboard", amountCents: 8_950, author: basia, changes: [] },
    {
      title: "Office chairs, 4 pieces",
      amountCents: 71_600,
      author: anna,
      changes: [],
    },
    { title: "USB-C cables", amountCents: 4_275, author: basia, changes: [] },
  ];
}

function demoContext(
  organizationId: string,
  userId: string,
  orgRole: OrgRole,
): OrgContext {
  return {
    organizationId,
    userId,
    orgRole,
    userRole: "user",
    serviceMode: false,
    impersonatedBy: null,
    timezone: DEFAULT_TIMEZONE,
  };
}

async function createDemoRequest(
  { title, amountCents, author, changes }: DemoRequest,
  approver: OrgContext,
): Promise<void> {
  const { organizationId, userId } = author;
  const recordId = await withUniqueNumber(requestNumbers, () =>
    prisma.$transaction(async (tx) => {
      const { number } = await nextNumber(tx, author, requestNumbers);
      const { id } = await tx.purchaseRequest.create({
        data: {
          organizationId,
          createdById: userId,
          number,
          title,
          amountCents,
        },
      });
      await startWorkflow(tx, requestWorkflow, author, id);
      return id;
    }),
  );
  for (const change of changes) {
    await prisma.$transaction((tx) =>
      applyTransition(tx, requestWorkflow, approver, { ...change, recordId }),
    );
  }
}

export async function createDemoRequests(
  organizationId: string,
  { annaId, basiaId }: DemoPeople,
): Promise<void> {
  const existing = await prisma.purchaseRequest.count({
    where: { organizationId },
  });
  if (existing > 0) {
    return;
  }
  const anna = demoContext(organizationId, annaId, "admin");
  const basia = demoContext(organizationId, basiaId, "member");
  for (const request of demoRequests(anna, basia)) {
    await createDemoRequest(request, anna);
  }
}
