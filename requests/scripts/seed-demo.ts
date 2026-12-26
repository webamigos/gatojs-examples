/* eslint-disable no-console -- a command-line script: the console is its output */
import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

async function main(): Promise<void> {
  const {
    assertLocal,
    createDemoAdmin,
    createDemoMember,
    DEMO_ADMIN_EMAIL,
    DEMO_PASSWORD,
  } = await import("./lib/demo");
  assertLocal(process.env);
  const { createDemoRequests } = await import("./lib/demo-requests");
  const { prisma } = await import("@/shared/lib/prisma");

  try {
    const { organizationId } = await createDemoAdmin("Acme");
    const annaId = await createDemoMember(organizationId, {
      email: "anna@example.com",
      name: "Anna",
      role: "admin",
    });
    const basiaId = await createDemoMember(organizationId, {
      email: "basia@example.com",
      name: "Basia",
      role: "member",
    });
    await createDemoRequests(organizationId, { annaId, basiaId });
    console.log(`Sign in with one of these accounts (local only):

  ${DEMO_ADMIN_EMAIL}   manages all users and organizations, approves requests
  anna@example.com    admin of Acme, approves requests of other people
  basia@example.com   member of Acme, only creates requests

  Password of all three: ${DEMO_PASSWORD}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
