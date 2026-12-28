import { vi } from "vitest";
import { availableTransitions } from "@/features/workflows/server";
import { auth } from "@/shared/lib/auth";
import { getOrgContext } from "@/shared/lib/auth/org-context";
import { prisma } from "@/shared/lib/prisma";
import { withoutTenantScope } from "@/shared/lib/tenant-scope";
import {
  createOrganization,
  createSession,
  createUser,
  resetDatabase,
} from "@/test/integration/database";
import { requestWorkflow } from "../request-workflow";
import { createRequestCommand } from "../services/commands/create-request-command";
import { getRequestQuery } from "../services/queries/get-request-query";

type GetSession = typeof auth.api.getSession;

export interface World {
  anna: string;
  basia: string;
  celina: string;
  dora: string;
  erik: string;
  olga: string;
  fiona: string;
  acme: string;
  globex: string;
}

function setSession(value: object | null): void {
  vi.spyOn(auth.api, "getSession").mockImplementation(
    (async () => value) as unknown as GetSession,
  );
}

async function person(name: string): Promise<string> {
  const { id } = await createUser({ email: `${name}@example.com` });
  return id;
}

export async function createWorld(): Promise<World> {
  await resetDatabase();
  setSession(null);
  const anna = await person("anna");
  const basia = await person("basia");
  const celina = await person("celina");
  const dora = await person("dora");
  const erik = await person("erik");
  const olga = await person("olga");
  const fiona = await person("fiona");
  const acme = await createOrganization({
    name: "Acme",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    members: [
      { userId: anna, role: "admin" },
      { userId: basia, role: "member" },
      { userId: dora, role: "admin" },
      { userId: olga, role: "owner" },
    ],
  });
  const globex = await createOrganization({
    name: "Globex",
    createdAt: new Date("2026-02-01T00:00:00.000Z"),
    members: [{ userId: celina, role: "owner" }],
  });
  await prisma.member.createMany({
    data: [
      { organizationId: acme.id, userId: erik, role: "accountant" },
      { organizationId: globex.id, userId: fiona, role: "accountant" },
    ],
  });
  return {
    anna,
    basia,
    celina,
    dora,
    erik,
    olga,
    fiona,
    acme: acme.id,
    globex: globex.id,
  };
}

export async function signInAs(
  userId: string,
  organizationId: string,
): Promise<void> {
  const session = await createSession({
    userId,
    activeOrganizationId: organizationId,
  });
  setSession({
    user: { id: userId, role: "user" },
    session: { id: session.id, activeOrganizationId: organizationId },
  });
}

export function signOut(): void {
  setSession(null);
}

export async function createdId(
  title: string,
  amount = "120",
): Promise<string> {
  const result = await createRequestCommand({ title, amount });
  return result.data?.id ?? "";
}

export async function approvalRoundFor(
  requestId: string,
): Promise<string | undefined> {
  const request = await getRequestQuery(requestId);
  if (request === null) {
    return undefined;
  }
  const transitions = await availableTransitions(
    requestWorkflow,
    await getOrgContext(),
    request,
  );
  return transitions.find(({ name }) => name === "approve")?.approval?.round;
}

export async function savedRequests(organizationId: string) {
  return withoutTenantScope("test assertion", () =>
    prisma.purchaseRequest.findMany({
      where: { organizationId },
      select: {
        number: true,
        title: true,
        amountCents: true,
        status: true,
        createdById: true,
      },
      orderBy: { createdAt: "asc" },
    }),
  );
}

export async function historyOf(requestId: string) {
  return withoutTenantScope("test assertion", () =>
    prisma.statusChange.findMany({
      where: { recordId: requestId },
      select: {
        transition: true,
        fromStatus: true,
        toStatus: true,
        reason: true,
        actorUserId: true,
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
  );
}

export async function auditedActions(
  organizationId: string,
): Promise<string[]> {
  const rows = await withoutTenantScope("test assertion", () =>
    prisma.auditLog.findMany({
      where: { organizationId },
      select: { action: true },
      orderBy: { createdAt: "asc" },
    }),
  );
  return rows.map(({ action }) => action);
}
