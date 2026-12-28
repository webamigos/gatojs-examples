import { nextNumber, withUniqueNumber } from "@/features/numbering/api";
import { requestNumbers } from "@/features/requests/request-numbers";
import { requestWorkflow } from "@/features/requests/request-workflow";
import { applyTransition, startWorkflow } from "@/features/workflows/api";
import type { TransitionInput } from "@/features/workflows/contracts/transition.schemas";
import { approvalRound as roundOf } from "@/features/workflows/services/approval-round";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import type { OrgRole } from "@/shared/lib/auth/roles";
import { prisma } from "@/shared/lib/prisma";
import { DEFAULT_TIMEZONE } from "@/shared/lib/timezone";

type Approver = "daniel" | "priya";

interface DemoChange extends Omit<TransitionInput, "recordId" | "round"> {
  by: Approver;
}

interface DemoRequest {
  title: string;
  amountCents: number;
  author: OrgContext;
  changes: DemoChange[];
}

export interface DemoPeople {
  danielId: string;
  priyaId: string;
  ellenId: string;
}

type Approvers = Record<Approver, OrgContext>;

function approveBy(by: Approver): DemoChange {
  return { by, transition: "approve", from: "PENDING" };
}

function demoRequests(ellen: OrgContext, daniel: OrgContext): DemoRequest[] {
  return [
    {
      title: "Pallet jack",
      amountCents: 129_000,
      author: ellen,
      changes: [approveBy("daniel")],
    },
    {
      title: "Excavator rental, 3 months",
      amountCents: 2_400_000,
      author: ellen,
      changes: [approveBy("daniel"), approveBy("priya")],
    },
    {
      title: "Espresso machine for the depot",
      amountCents: 129_900,
      author: ellen,
      changes: [
        {
          by: "daniel",
          transition: "reject",
          from: "PENDING",
          reason: "The old one still works",
        },
      ],
    },
    {
      title: "Two cargo vans (lease)",
      amountCents: 1_860_000,
      author: ellen,
      changes: [
        approveBy("daniel"),
        {
          by: "priya",
          transition: "reject",
          from: "PENDING",
          reason: "Please get a quote from a second leasing company first.",
        },
        {
          by: "daniel",
          transition: "reopen",
          from: "REJECTED",
          reason:
            "Second quote attached. Fleetline offers the same vans 7% cheaper.",
        },
        approveBy("daniel"),
      ],
    },
    {
      title: "Forklift battery",
      amountCents: 645_000,
      author: ellen,
      changes: [approveBy("daniel")],
    },
    {
      title: "Trailer telematics",
      amountCents: 980_000,
      author: ellen,
      changes: [approveBy("daniel")],
    },
    {
      title: "Generator repair",
      amountCents: 520_000,
      author: ellen,
      changes: [],
    },
    {
      title: "Winter tyres for vans",
      amountCents: 396_000,
      author: ellen,
      changes: [],
    },
    {
      title: "Front desk laptops",
      amountCents: 499_900,
      author: ellen,
      changes: [],
    },
    {
      title: "Floor scrubber",
      amountCents: 235_000,
      author: ellen,
      changes: [],
    },
    {
      title: "Safety boots, 12 pairs",
      amountCents: 114_000,
      author: ellen,
      changes: [],
    },
    {
      title: "Printer service, 2027",
      amountCents: 78_000,
      author: ellen,
      changes: [],
    },
    {
      title: "Office chairs, 4 pieces",
      amountCents: 71_600,
      author: daniel,
      changes: [],
    },
  ];
}

function demoContext(
  organizationId: string,
  userId: string,
  orgRole: OrgRole,
  memberRole: string = orgRole,
): OrgContext {
  return {
    organizationId,
    userId,
    orgRole,
    memberRole,
    userRole: "user",
    serviceMode: false,
    impersonatedBy: null,
    timezone: DEFAULT_TIMEZONE,
  };
}

// WHY: `availableTransitions` loads next-intl, which a script cannot run; the round comes
// from the same function the module uses to check an approval.
async function approvalRound(
  approver: OrgContext,
  recordId: string,
): Promise<string> {
  const request = await prisma.purchaseRequest.findFirstOrThrow({
    where: { id: recordId, organizationId: approver.organizationId },
  });
  return roundOf(requestWorkflow, "approve", request).round;
}

async function applyDemoChange(
  { by, ...change }: DemoChange,
  recordId: string,
  approvers: Approvers,
): Promise<void> {
  const approver = approvers[by];
  const round =
    change.transition === "approve"
      ? await approvalRound(approver, recordId)
      : undefined;
  await prisma.$transaction((tx) =>
    applyTransition(tx, requestWorkflow, approver, {
      ...change,
      recordId,
      round,
    }),
  );
}

async function createDemoRequest(
  { title, amountCents, author, changes }: DemoRequest,
  approvers: Approvers,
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
    await applyDemoChange(change, recordId, approvers);
  }
}

export async function createDemoRequests(
  organizationId: string,
  { danielId, priyaId, ellenId }: DemoPeople,
): Promise<void> {
  const existing = await prisma.purchaseRequest.count({
    where: { organizationId },
  });
  if (existing > 0) {
    return;
  }
  const daniel = demoContext(organizationId, danielId, "admin");
  const priya = demoContext(organizationId, priyaId, "member", "accountant");
  const ellen = demoContext(organizationId, ellenId, "member");
  for (const request of demoRequests(ellen, daniel)) {
    await createDemoRequest(request, { daniel, priya });
  }
}
