import { nextNumber, withUniqueNumber } from "@/features/numbering/api";
import { requestNumbers } from "@/features/requests/request-numbers";
import { requestWorkflow } from "@/features/requests/request-workflow";
import { startWorkflow } from "@/features/workflows/api";
import {
  seedTransition,
  type SeedTransitionInput,
} from "@/features/workflows/seed";
import gatoConfig from "@/gato.config";
import type { OrgContext } from "@/shared/lib/auth/org-context";
import { roleCatalog } from "@/shared/lib/auth/project-roles";
import { resolveMemberRole } from "@/shared/lib/auth/role-catalog";
import { prisma } from "@/shared/lib/prisma";
import { resolveTimezone } from "@/shared/lib/timezone";

type Person = "daniel" | "priya" | "ellen";

interface DemoChange extends Omit<SeedTransitionInput, "recordId"> {
  by: Person;
}

interface DemoRequest {
  title: string;
  amountCents: number;
  author: Person;
  changes: DemoChange[];
}

export interface DemoPeople {
  danielId: string;
  priyaId: string;
  ellenId: string;
}

type PeopleIds = Record<Person, string>;

function approveBy(by: Person): DemoChange {
  return { by, transition: "approve", from: "PENDING" };
}

const DEMO_REQUESTS: DemoRequest[] = [
  {
    title: "Pallet jack",
    amountCents: 129_000,
    author: "ellen",
    changes: [approveBy("daniel")],
  },
  {
    title: "Excavator rental, 3 months",
    amountCents: 2_400_000,
    author: "ellen",
    changes: [approveBy("daniel"), approveBy("priya")],
  },
  {
    title: "Espresso machine for the depot",
    amountCents: 129_900,
    author: "ellen",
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
    author: "ellen",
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
    author: "ellen",
    changes: [approveBy("daniel")],
  },
  {
    title: "Trailer telematics",
    amountCents: 980_000,
    author: "ellen",
    changes: [approveBy("daniel")],
  },
  {
    title: "Generator repair",
    amountCents: 520_000,
    author: "ellen",
    changes: [],
  },
  {
    title: "Winter tyres for vans",
    amountCents: 396_000,
    author: "ellen",
    changes: [],
  },
  {
    title: "Front desk laptops",
    amountCents: 499_900,
    author: "ellen",
    changes: [],
  },
  {
    title: "Floor scrubber",
    amountCents: 235_000,
    author: "ellen",
    changes: [],
  },
  {
    title: "Safety boots, 12 pairs",
    amountCents: 114_000,
    author: "ellen",
    changes: [],
  },
  {
    title: "Printer service, 2027",
    amountCents: 78_000,
    author: "ellen",
    changes: [],
  },
  {
    title: "Office chairs, 4 pieces",
    amountCents: 71_600,
    author: "daniel",
    changes: [],
  },
];

const sendNothing = async (): Promise<void> => {};

// WHY: the workflows module has no seed counterpart of `startWorkflow`, which needs a context
// for the "Created" line; it is read from the author's membership, never written by hand.
async function authorContext(
  organizationId: string,
  userId: string,
): Promise<OrgContext> {
  const member = await prisma.member.findUniqueOrThrow({
    where: { organizationId_userId: { organizationId, userId } },
    select: { role: true, organization: { select: { timezone: true } } },
  });
  const { base, name } = resolveMemberRole(roleCatalog, member.role);
  return {
    organizationId,
    userId,
    orgRole: base,
    memberRole: name,
    userRole: "user",
    serviceMode: false,
    impersonatedBy: null,
    timezone: resolveTimezone(
      member.organization.timezone,
      gatoConfig.timezone,
    ),
  };
}

async function createDemoRequest(
  organizationId: string,
  { title, amountCents, author, changes }: DemoRequest,
  people: PeopleIds,
): Promise<void> {
  const context = await authorContext(organizationId, people[author]);
  const recordId = await withUniqueNumber(requestNumbers, () =>
    prisma.$transaction(async (tx) => {
      const { number } = await nextNumber(tx, context, requestNumbers);
      const { id } = await tx.purchaseRequest.create({
        data: {
          organizationId,
          createdById: context.userId,
          number,
          title,
          amountCents,
        },
      });
      await startWorkflow(tx, requestWorkflow, context, id);
      return id;
    }),
  );
  for (const { by, ...change } of changes) {
    await seedTransition(
      requestWorkflow,
      { organizationId, userId: people[by] },
      { ...change, recordId },
      sendNothing,
    );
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
  const people = { daniel: danielId, priya: priyaId, ellen: ellenId };
  for (const request of DEMO_REQUESTS) {
    await createDemoRequest(organizationId, request, people);
  }
}
