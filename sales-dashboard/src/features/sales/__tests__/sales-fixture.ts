import { vi } from "vitest";
import { auth } from "@/shared/lib/auth";
import { prisma } from "@/shared/lib/prisma";
import { withoutTenantScope } from "@/shared/lib/tenant-scope";
import {
  createOrganization,
  createSession,
  createUser,
  resetDatabase,
} from "@/test/integration/database";
import type { BranchName } from "../contracts/sales.types";

type GetSession = typeof auth.api.getSession;

export interface World {
  acme: string;
  globex: string;
  olga: string;
  adam: string;
  maja: string;
  marek: string;
  nina: string;
  celina: string;
  harbour: BranchName;
  oldMill: BranchName;
  riverside: BranchName;
  globexHarbour: BranchName;
}

export interface SaleRow {
  branch: BranchName;
  soldOn: string;
  total: string;
  product?: string;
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

async function createBranch(
  organizationId: string,
  name: string,
  managerId: string | null,
): Promise<BranchName> {
  return withoutTenantScope("test data", () =>
    prisma.branch.create({
      data: { organizationId, name, managerId },
      select: { id: true, name: true },
    }),
  );
}

export async function createWorld(): Promise<World> {
  await resetDatabase();
  setSession(null);
  const olga = await person("olga");
  const adam = await person("adam");
  const maja = await person("maja");
  const marek = await person("marek");
  const nina = await person("nina");
  const celina = await person("celina");
  const acme = await createOrganization({
    name: "Acme",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    members: [
      { userId: olga, role: "owner" },
      { userId: adam, role: "admin" },
      { userId: maja, role: "member" },
      { userId: marek, role: "member" },
      { userId: nina, role: "member" },
    ],
  });
  const globex = await createOrganization({
    name: "Globex",
    createdAt: new Date("2026-02-01T00:00:00.000Z"),
    members: [
      { userId: celina, role: "owner" },
      { userId: maja, role: "member" },
    ],
  });
  return {
    acme: acme.id,
    globex: globex.id,
    olga,
    adam,
    maja,
    marek,
    nina,
    celina,
    riverside: await createBranch(acme.id, "Riverside", marek),
    harbour: await createBranch(acme.id, "Harbour", maja),
    oldMill: await createBranch(acme.id, "Old Mill", marek),
    globexHarbour: await createBranch(globex.id, "Harbour", null),
  };
}

export async function addSales(
  organizationId: string,
  sales: readonly SaleRow[],
): Promise<void> {
  await withoutTenantScope("test data", () =>
    prisma.sale.createMany({
      data: sales.map(({ branch, soldOn, total, product = "Coffee" }) => ({
        organizationId,
        branchId: branch.id,
        product,
        soldOn: new Date(`${soldOn}T00:00:00.000Z`),
        total,
      })),
    }),
  );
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
