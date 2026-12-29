/* eslint-disable no-console -- a command-line script: the console is its output */
import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

async function main(): Promise<void> {
  const {
    assertDemoAllowed,
    createDemoAdmin,
    createDemoMember,
    DEMO_ADMIN_EMAIL,
    DEMO_PASSWORD,
  } = await import("./lib/demo");
  assertDemoAllowed(process.env);
  const { createDemoRequests } = await import("./lib/demo-requests");
  const { prisma } = await import("@/shared/lib/prisma");

  try {
    const { organizationId } = await createDemoAdmin(
      "Northwind Rentals",
      "Nora Whitfield",
    );
    const danielId = await createDemoMember(organizationId, {
      email: "daniel@example.com",
      name: "Daniel Reyes",
      role: "admin",
    });
    const priyaId = await createDemoMember(organizationId, {
      email: "priya@example.com",
      name: "Priya Raman",
      role: "accountant",
    });
    const ellenId = await createDemoMember(organizationId, {
      email: "ellen@example.com",
      name: "Ellen Marsh",
      role: "member",
    });
    await createDemoRequests(organizationId, { danielId, priyaId, ellenId });
    console.log(`Sign in with one of these accounts (local only):

  ${DEMO_ADMIN_EMAIL}   Nora Whitfield, owner of Northwind Rentals: manages users, gives the department approval
  daniel@example.com  Daniel Reyes, admin: gives the department approval
  priya@example.com   Priya Raman, accountant: gives the finance approval from 5,000 EUR
  ellen@example.com   Ellen Marsh, member: only creates requests

  Password of all four: ${DEMO_PASSWORD}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
