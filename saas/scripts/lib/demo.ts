import { adminCreate } from "./admin-create";
import { auth } from "@/shared/lib/auth";
import type { OrgRole } from "@/shared/lib/auth/roles";
import { runOrganizationSetup } from "@/shared/lib/modules/setup";
import { prisma } from "@/shared/lib/prisma";

export const DEMO_PASSWORD = "demo-password";
export const DEMO_ADMIN_EMAIL = "admin@example.com";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

export class NotLocalError extends Error {
  name = "NotLocalError";
}

export function assertLocal(env: Record<string, string | undefined>): void {
  if (env.TARGET_ENV !== "local") {
    throw new NotLocalError(
      `Demo data is only for TARGET_ENV=local (got: "${env.TARGET_ENV ?? ""}")`,
    );
  }
  const url = env.DATABASE_URL ?? "";
  if (!URL.canParse(url) || !LOCAL_HOSTS.includes(new URL(url).hostname)) {
    throw new NotLocalError("Demo data is only for a database on localhost");
  }
}

export async function createDemoAdmin(organizationName: string) {
  return adminCreate({
    email: DEMO_ADMIN_EMAIL,
    password: DEMO_PASSWORD,
    name: "Demo Admin",
    orgName: organizationName,
    yes: true,
    interactive: false,
    confirm: async () => true,
  });
}

export async function createDemoOrganization(
  name: string,
  slug: string,
): Promise<string> {
  const { id } = await prisma.organization.upsert({
    where: { slug },
    create: { name, slug },
    update: {},
    select: { id: true },
  });
  await runOrganizationSetup(id, { hook: "onOrganizationCreated" });
  return id;
}

async function ensureUser(email: string, name: string): Promise<string> {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing !== null) {
    return existing.id;
  }
  const { user } = await auth.api.createUser({
    body: {
      email,
      name,
      password: DEMO_PASSWORD,
      role: "user",
      data: { emailVerified: true },
    },
  });
  return user.id;
}

export async function createDemoMember(
  organizationId: string,
  person: { email: string; name: string; role: OrgRole },
): Promise<string> {
  const userId = await ensureUser(person.email, person.name);
  await prisma.member.upsert({
    where: { organizationId_userId: { organizationId, userId } },
    create: { organizationId, userId, role: person.role },
    update: {},
  });
  return userId;
}
