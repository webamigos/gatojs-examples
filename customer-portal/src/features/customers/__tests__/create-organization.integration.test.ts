import { serializeSignedCookie } from "better-call";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// WHY: with MULTI_ORG=false better-auth refuses everybody, also without the rule of this module.
vi.hoisted(() => {
  process.env.MULTI_ORG = "true";
});

import { auth } from "@/shared/lib/auth";
import { prisma } from "@/shared/lib/prisma";
import {
  createOrganization,
  createSession,
  createUser,
  resetDatabase,
} from "@/test/integration/database";

const NEW_CUSTOMER = { name: "Initech", slug: "initech" };

async function signedInHeaders(userId: string): Promise<Headers> {
  const { id } = await createSession({ userId, activeOrganizationId: null });
  const { token } = await prisma.session.findUniqueOrThrow({
    where: { id },
    select: { token: true },
  });
  const cookie = await serializeSignedCookie(
    "better-auth.session_token",
    token,
    process.env.BETTER_AUTH_SECRET ?? "",
  );
  return new Headers({ cookie: cookie.split(";")[0] ?? "" });
}

function post(headers: Headers, body: object = NEW_CUSTOMER) {
  headers.set("content-type", "application/json");
  headers.set("origin", "http://localhost:3000");
  return auth.handler(
    new Request("http://localhost:3000/api/auth/organization/create", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
}

async function organizationNames(): Promise<string[]> {
  const rows = await prisma.organization.findMany({
    select: { name: true },
    orderBy: { name: "asc" },
  });
  return rows.map(({ name }) => name);
}

let anna: string;
let admin: string;

beforeEach(async () => {
  await resetDatabase();
  ({ id: anna } = await createUser({ email: "anna@example.com" }));
  ({ id: admin } = await createUser({
    email: "office@example.com",
    role: "admin",
  }));
  await createOrganization({
    name: "Acme",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    members: [{ userId: anna, role: "admin" }],
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("creating an organization", () => {
  it("is refused over HTTP to an admin of a customer", async () => {
    const response = await post(await signedInHeaders(anna));

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      code: "ORGANIZATION_ADMIN_REQUIRED",
    });
    expect(await organizationNames()).toEqual(["Acme"]);
  });

  it("is refused through auth.api to a person without a customer", async () => {
    const { id } = await createUser({ email: "eve@example.com" });

    await expect(
      auth.api.createOrganization({
        headers: await signedInHeaders(id),
        body: NEW_CUSTOMER,
      }),
    ).rejects.toMatchObject({
      statusCode: 403,
      body: { code: "ORGANIZATION_ADMIN_REQUIRED" },
    });
    expect(await organizationNames()).toEqual(["Acme"]);
  });

  it("works for a global admin", async () => {
    const response = await post(await signedInHeaders(admin));

    expect(response.status).toBe(200);
    expect(await organizationNames()).toEqual(["Acme", "Initech"]);
  });

  it("is refused without a session, also with the id of an admin in the body", async () => {
    const response = await post(new Headers(), {
      ...NEW_CUSTOMER,
      userId: admin,
    });

    expect(response.ok).toBe(false);
    expect(await organizationNames()).toEqual(["Acme"]);
  });
});
